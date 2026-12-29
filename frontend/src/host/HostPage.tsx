// Presentatiescherm met host-bediening.
import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Eye, FastForward, ListOrdered, Play, RotateCcw, SkipForward, Users } from 'lucide-react';
import type { HostView } from '../../../backend/src/types';
import { post, useView } from '../lib/useView';
import { ConnectionBanner, GhostButton, GoldButton, InvalidLink, Loading, useTvZoom } from '../lib/ui';
import WaitScreen from './WaitScreen';
import QuestionScreen from './QuestionScreen';
import RevealScreen from './RevealScreen';
import StandingsScreen from './StandingsScreen';
import FinalScreen from './FinalScreen';
import SubmissionsScreen from './SubmissionsScreen';

type Action = 'next' | 'back' | 'skip' | 'reset' | 'reveal_all' | 'reveal_top3';

/** Waar de host een stap terug kan (zelfde regels als hostAction('back') op de server) */
function canGoBack(view: HostView): boolean {
  switch (view.phase) {
    case 'lobby':
    case 'final':
      return true;
    case 'reveal':
      return (view.reveal?.step ?? 0) > 0;
    case 'standings':
      return !view.skipped;
    default:
      return false;
  }
}

function phaseLabel(view: HostView): string {
  const q = `Vraag ${view.questionNumber} van ${view.questionCount}`;
  switch (view.phase) {
    case 'teaser':
      return 'Vooravond · Friendly Fire';
    case 'lobby':
      return 'Wachtkamer';
    case 'question':
      return `${q} · ${view.question?.target === 'couples' ? 'Stellen · ' : ''}${view.question?.kind === 'group' ? 'Groepsvolgorde' : 'Vaste volgorde'}`;
    case 'reveal':
      return `Onthulling · ${q}${view.reveal?.target === 'couples' ? ' · Stellen' : ''}`;
    case 'standings':
      return `Tussenstand na vraag ${view.questionNumber}`;
    case 'final':
      return 'Eindstand';
  }
}

/** Tekst op de knop voor de volgende stap van de onthulling */
function revealLabel(r: NonNullable<HostView['reveal']>): string {
  const n = r.places.length;
  if (r.hasQuips) {
    if (r.step % 2 === 1) return r.target === 'couples' ? 'Onthul stel' : 'Onthul avatar';
    return `Toon zin voor plek ${n - r.step / 2}`;
  }
  return `Onthul plek ${n - r.step}`;
}

const RESET_TEXT = 'Het hele spel opnieuw beginnen? Alle punten gaan verloren en iedereen gaat terug naar de teaser. De vooraf-rankings blijven bewaard.';

function Controls({ view, act, submissions, setSubmissions }: { view: HostView; act: (a: Action) => void; submissions: boolean; setSubmissions: (v: boolean) => void }) {
  const reset = () => window.confirm(RESET_TEXT) && act('reset');
  switch (view.phase) {
    case 'teaser':
      return (
        <>
          {submissions ? (
            <GhostButton onClick={() => setSubmissions(false)}>
              <ArrowLeft className="w-3.5 h-3.5" />
              Terug
            </GhostButton>
          ) : (
            <GhostButton onClick={() => setSubmissions(true)}>
              <ListOrdered className="w-3.5 h-3.5 text-[#F2C94C]" />
              Bekijk inzendingen
            </GhostButton>
          )}
          <GoldButton onClick={() => act('next')}>
            <Users className="w-4 h-4" />
            {submissions ? 'Naar lobby' : 'Open lobby'}
          </GoldButton>
        </>
      );
    case 'lobby':
      return (
        <GoldButton onClick={() => act('next')}>
          <Play className="w-4 h-4 fill-current" />
          Start vraag 1
        </GoldButton>
      );
    case 'question':
      return (
        <>
          <GhostButton onClick={() => act('skip')}>
            <SkipForward className="w-3.5 h-3.5" />
            Overslaan
          </GhostButton>
          <GoldButton onClick={() => act('next')}>
            <FastForward className="w-4 h-4" />
            Sluit vraag & onthul
          </GoldButton>
        </>
      );
    case 'reveal': {
      const r = view.reveal;
      if (!r) return null;
      if (!r.complete)
        return (
          <>
            {r.canJumpToTop3 && <GhostButton onClick={() => act('reveal_top3')}>Naar top 3</GhostButton>}
            <GhostButton onClick={() => act('reveal_all')}>Onthul alles</GhostButton>
            <GoldButton onClick={() => act('next')}>
              <Eye className="w-4 h-4" />
              {revealLabel(r)}
            </GoldButton>
          </>
        );
      if (r.places.length > 0 && !r.showScores)
        return (
          <GoldButton onClick={() => act('next')}>
            Bekijk ronde-punten
            <ArrowRight className="w-4 h-4" />
          </GoldButton>
        );
      return (
        <GoldButton onClick={() => act('next')}>
          Tussenstand
          <ArrowRight className="w-4 h-4" />
        </GoldButton>
      );
    }
    case 'standings':
      return (
        <GoldButton onClick={() => act('next')}>
          {view.questionNumber < view.questionCount ? `Start vraag ${view.questionNumber + 1}` : 'Bekijk eindstand'}
          <ArrowRight className="w-4 h-4" />
        </GoldButton>
      );
    case 'final':
      return (
        <GoldButton onClick={reset}>
          <RotateCcw className="w-4 h-4" />
          Opnieuw spelen
        </GoldButton>
      );
  }
}

export default function HostPage({ token }: { token: string }) {
  const { view, clockOffset, status } = useView<HostView>(`/api/host/${token}/events`);
  const { zoom, height } = useTvZoom();
  const act = (action: Action) => void post(`/api/host/${token}/action`, { action });
  // lokale weergave in de teaser; geen fase op de server
  const [submissions, setSubmissions] = useState(false);
  const showSubmissions = submissions && view?.phase === 'teaser';

  // Spatie of Enter = "volgende stap", ook door de onthulling heen; pijltje links = stap terug
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === ' ' || e.key === 'Enter') && view && view.phase !== 'final' && !showSubmissions) {
        e.preventDefault();
        act('next');
      }
      if (e.key === 'ArrowLeft' && view && canGoBack(view)) {
        e.preventDefault();
        act('back');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (status === 'invalid') return <InvalidLink />;
  if (!view) return <Loading />;

  let screen: ReactNode = null;
  if (view.phase === 'teaser' || view.phase === 'lobby') screen = showSubmissions ? <SubmissionsScreen token={token} view={view} /> : <WaitScreen view={view} />;
  if (view.phase === 'question' && view.question) screen = <QuestionScreen view={view} clockOffset={clockOffset} />;
  if (view.phase === 'reveal' && view.reveal) screen = <RevealScreen view={view} onNext={() => act('next')} />;
  if (view.phase === 'standings') screen = <StandingsScreen view={view} />;
  if (view.phase === 'final') screen = <FinalScreen view={view} />;

  // vraag en onthulling vullen precies het scherm en scrollen nooit, ook niet met 8 opties en 16 spelers
  const fixed = view.phase === 'question' || view.phase === 'reveal';
  return (
    <div style={fixed ? { zoom, height } : { zoom, minHeight: height }} className={`flex flex-col bg-[#0D101A] ${fixed ? 'overflow-hidden' : ''}`}>
      <ConnectionBanner status={status} />
      <div className={`px-6 ${fixed ? 'py-2.5' : 'py-4'} shrink-0 border-b border-white/8 bg-[#111524] flex items-center justify-between gap-6`}>
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display font-bold text-lg tracking-tight text-[#F6F4EE] whitespace-nowrap">Friendly Fire</span>
          <span className="text-white/25" aria-hidden="true">
            ·
          </span>
          <span className="text-sm text-[#949BB0] truncate">{phaseLabel(view)}</span>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {canGoBack(view) && (
            <GhostButton onClick={() => act('back')}>
              <ArrowLeft className="w-3.5 h-3.5" />
              Stap terug
            </GhostButton>
          )}
          <Controls view={view} act={act} submissions={showSubmissions} setSubmissions={setSubmissions} />
          {view.phase !== 'final' && (
            <button
              type="button"
              title="Opnieuw beginnen"
              onClick={() => window.confirm(RESET_TEXT) && act('reset')}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-[#7D859B] hover:bg-white/8 hover:text-[#C7C3B8] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      <div className={`flex-1 px-6 lg:px-8 flex flex-col justify-between ${fixed ? 'min-h-0 py-4 gap-3' : 'py-6 lg:py-8 gap-6'}`}>{screen}</div>
    </div>
  );
}
