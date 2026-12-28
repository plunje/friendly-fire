// Teaser en lobby op het grote scherm. Nooit links of tokens tonen.
import { Check } from 'lucide-react';
import type { HostView } from '../../../backend/src/types';
import { Face } from '../lib/Avatar';

export default function WaitScreen({ view }: { view: HostView }) {
  const teaser = view.phase === 'teaser';
  const opened = view.players.filter((p) => p.joined).length;
  // tot 10 spelers grote kaarten; meer spelers compact, zodat alles op één tv-scherm past
  const compact = view.players.length > 10;
  return (
    <>
      <div className="space-y-2 max-w-2xl">
        <div className="text-sm font-medium text-[#F2C94C]">
          Oudejaarsavond · {view.players.length} spelers · {view.questionCount} vragen
        </div>
        <h1 className="font-display text-3xl lg:text-4xl font-extrabold text-[#F6F4EE] leading-tight">
          {teaser ? 'Iedereen weet het: we spelen Friendly Fire!' : 'De avond gaat beginnen. Iedereen ingelogd?'}
        </h1>
        <p className="text-base text-[#A5ACBF]">
          {teaser
            ? 'Via hun persoonlijke link vullen vrienden nu anoniem hun vooraf-ranking in, met opmerkingen. Klik op "Open lobby" zodra de groep voor de tv zit.'
            : 'Elke vraag gaat over 4 vrienden uit de groep. Zet ze razendsnel in de juiste volgorde op je mobiel.'}
        </p>
      </div>

      <div className={`grid gap-3 ${compact ? 'grid-cols-6' : 'grid-cols-2 sm:grid-cols-5'}`}>
        {view.players.map((p) => (
          <div
            key={p.id}
            className={`rounded-2xl bg-[#151A2A] border border-white/8 flex items-center gap-2.5 ${compact ? 'p-2.5' : 'p-3.5 flex-col text-center'}`}
          >
            <Face friends={view.friends} id={p.id} size={compact ? 'md' : 'lg'} />
            <div className="min-w-0">
              <div className="font-display font-bold text-sm text-[#F6F4EE]">{p.name}</div>
              {teaser ? (
                <div className={`text-[11px] font-mono tabular-nums mt-0.5 ${(view.preRankCounts?.[p.id] ?? 0) > 0 ? 'text-emerald-400' : 'text-[#7D859B]'}`}>
                  {view.preRankCounts?.[p.id] ?? 0}/{view.questionCount} ingevuld
                </div>
              ) : p.joined ? (
                <div className={`text-[11px] font-medium text-emerald-400 mt-0.5 flex items-center gap-1 ${compact ? '' : 'justify-center'}`}>
                  <Check className="w-3 h-3" />
                  Link geopend
                </div>
              ) : (
                <div className="text-[11px] text-[#7D859B] mt-0.5">Nog niet geopend</div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="text-xs text-[#949BB0] font-mono tabular-nums">
        {opened} / {view.players.length} links geopend
        {teaser && ` · ${Object.values(view.preRankCounts ?? {}).reduce((a, b) => a + b, 0)} rankings ingevuld`}
      </div>
    </>
  );
}
