// Eén proces: API + SSE + gebouwde frontend.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { streamSSE } from 'hono/streaming';
import { HOST_TOKEN, PLAYERS, playerByToken, playerPath } from './config/players';
import { COUPLES } from './config/couples';
import { QUESTIONS } from './config/questions';
import { RANK_MODE } from './config/settings';
import { Game, HostAction } from './game';
import { exportJson, rowsCsv, summaryCsv } from './prerank';
import { loadPreRanks, loadState, savePreRanks, saveState } from './store';

const PORT = Number(process.env.PORT ?? 8080);
const DEV = process.argv.includes('--dev');
// src/server.ts (ts-node) of dist/src/server.js (gebouwd)
const FRONTEND_DIST = path.resolve(__dirname, __filename.endsWith('.ts') ? '../../frontend/dist' : '../../../frontend/dist');

const game = new Game(PLAYERS, QUESTIONS, {
  couples: COUPLES,
  rankMode: RANK_MODE,
  persist: saveState,
  initial: loadState(),
  preRanks: loadPreRanks(),
  persistPreRanks: savePreRanks
});
game.resume();

const app = new Hono();
const unknownToken = { error: 'unknown_token' } as const;

/** SSE: stuur de view direct en bij elke wijziging, met een keep-alive elke 20 s */
function viewStream(c: Parameters<typeof streamSSE>[0], view: () => unknown) {
  return streamSSE(c, async (stream) => {
    let open = true;
    const send = () => stream.writeSSE({ event: 'view', data: JSON.stringify(view()) }).catch(() => {});
    const unsubscribe = game.subscribe(() => void send());
    stream.onAbort(() => {
      open = false;
      unsubscribe();
    });
    await send();
    while (open) {
      await stream.sleep(20_000);
      if (open) await stream.write(': ping\n\n').catch(() => {});
    }
  });
}

app.get('/api/player/:token/events', (c) => {
  const player = playerByToken(c.req.param('token'));
  if (!player) return c.json(unknownToken, 404);
  game.join(player.id);
  return viewStream(c, () => game.playerView(player.id));
});

app.post('/api/player/:token/answer', async (c) => {
  const player = playerByToken(c.req.param('token'));
  if (!player) return c.json(unknownToken, 404);
  const body = await c.req.json().catch(() => ({}));
  const error = game.submitAnswer(player.id, body.questionIndex, body.order);
  if (error === 'invalid_order') return c.json({ error }, 400);
  if (error) return c.json({ error }, 409);
  return c.json({ ok: true });
});

// Vooraf ranken
app.post('/api/player/:token/prerank', async (c) => {
  const player = playerByToken(c.req.param('token'));
  if (!player) return c.json(unknownToken, 404);
  const body = await c.req.json().catch(() => null);
  const result = game.submitPreRank(player.id, body);
  if ('error' in result) return c.json({ error: result.error }, result.error === 'invalid_prerank' ? 400 : 409);
  return c.json({ ok: true, savedAt: result.savedAt });
});

app.get('/api/host/:token/prerankings', (c) => {
  if (c.req.param('token') !== HOST_TOKEN) return c.json(unknownToken, 404);
  const data = exportJson(game.preRanks, PLAYERS, QUESTIONS, Date.now(), COUPLES, RANK_MODE);
  if (c.req.query('download')) c.header('Content-Disposition', 'attachment; filename="vooraf-rankings.json"');
  return c.json(data);
});

app.get('/api/host/:token/prerankings.csv', (c) => {
  if (c.req.param('token') !== HOST_TOKEN) return c.json(unknownToken, 404);
  c.header('Content-Type', 'text/csv; charset=utf-8');
  c.header('Content-Disposition', 'attachment; filename="vooraf-rankings.csv"');
  return c.body(rowsCsv(game.preRanks, [...PLAYERS, ...COUPLES], QUESTIONS));
});

app.get('/api/host/:token/prerankings-samenvatting.csv', (c) => {
  if (c.req.param('token') !== HOST_TOKEN) return c.json(unknownToken, 404);
  c.header('Content-Type', 'text/csv; charset=utf-8');
  c.header('Content-Disposition', 'attachment; filename="vooraf-samenvatting.csv"');
  return c.body(summaryCsv(game.preRanks, [...PLAYERS, ...COUPLES], QUESTIONS));
});

app.get('/api/host/:token/events', (c) => {
  if (c.req.param('token') !== HOST_TOKEN) return c.json(unknownToken, 404);
  return viewStream(c, () => game.hostView());
});

app.post('/api/host/:token/action', async (c) => {
  if (c.req.param('token') !== HOST_TOKEN) return c.json(unknownToken, 404);
  const body = await c.req.json().catch(() => ({}));
  const action = body.action as HostAction;
  if (!['next', 'back', 'skip', 'reset', 'reveal_all', 'reveal_top3'].includes(action)) return c.json({ error: 'invalid_action' }, 409);
  const error = game.hostAction(action);
  if (error) return c.json({ error }, 409);
  return c.json({ ok: true });
});

// Voor de Docker-healthcheck en om te zien welke versie draait
app.get('/api/health', (c) => c.json({ ok: true, version: process.env.APP_VERSION ?? 'dev' }));

app.all('/api/*', (c) => c.json({ error: 'not_found' }, 404));

// Gebouwde frontend + SPA-fallback, zodat /p/<token>/<id> en /host/<token> index.html krijgen
app.use('/assets/*', serveStatic({ root: path.relative(process.cwd(), FRONTEND_DIST) }));
app.get('*', (c) => {
  const index = path.join(FRONTEND_DIST, 'index.html');
  if (!fs.existsSync(index)) return c.text('Frontend nog niet gebouwd: npm run build in frontend/ (of gebruik Vite op :5173)', 503);
  return c.html(fs.readFileSync(index, 'utf8'));
});

/** Het meest waarschijnlijke thuisnetwerk-adres (192.168.x / 10.x vóór 172.x van Docker/WSL) */
function lanAddress(): string {
  const all = Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i!.address);
  return all.find((a) => a.startsWith('192.168.')) ?? all.find((a) => a.startsWith('10.')) ?? all[0] ?? 'localhost';
}

serve({ fetch: app.fetch, port: PORT }, () => {
  const base = process.env.PUBLIC_URL ?? `http://${lanAddress()}:${DEV ? 5173 : PORT}`;
  console.log(`\nFriendly Fire draait op poort ${PORT}${DEV ? ' (dev: open de links via Vite op :5173)' : ''}\n`);
  console.log(`Presentatiescherm: ${base}/host/${HOST_TOKEN}\n`);
  for (const p of PLAYERS) console.log(`  ${p.name.padEnd(12)} ${base}${playerPath(p)}`);
  console.log(`\nStand: fase ${game.state.phase}, vraag ${game.state.questionIndex + 1} van ${QUESTIONS.length}, ${RANK_MODE === 'all' ? 'alle opties' : 'selectie'} per vraag\n`);
});
