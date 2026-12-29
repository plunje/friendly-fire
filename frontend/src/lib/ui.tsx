// Gedeelde bouwstenen voor alle schermen.
import { useEffect, useState, type ReactNode } from 'react';
import type { ViewStatus } from './useView';

export function InvalidLink() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center text-center p-8 gap-3">
      <div className="w-14 h-14 rounded-2xl bg-[#191F31] border border-[#F2C94C]/30 flex items-center justify-center font-display text-2xl font-bold text-[#F2C94C]">
        ?
      </div>
      <h1 className="font-display text-2xl font-bold text-[#F6F4EE]">Deze link klopt niet</h1>
      <p className="text-sm text-[#949BB0]">Vraag de host om jouw persoonlijke link.</p>
    </div>
  );
}

export function Loading() {
  return <div className="min-h-dvh flex items-center justify-center text-[#949BB0] text-sm">Verbinden…</div>;
}

export function ConnectionBanner({ status }: { status: ViewStatus }) {
  if (status !== 'reconnecting') return null;
  return (
    <div className="fixed top-0 inset-x-0 z-50 bg-rose-600 text-white text-center text-sm font-semibold py-1.5 shadow-lg">
      Verbinding kwijt, opnieuw verbinden…
    </div>
  );
}

type ButtonProps = { onClick: () => void; children: ReactNode; disabled?: boolean; className?: string };

/** Gouden hoofdactie */
export function GoldButton({ onClick, children, disabled, className = '' }: ButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2 rounded-xl bg-[#F2C94C] hover:bg-[#F5D46B] text-[#0A0C12] font-display font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

/** Rustige bijactie */
export function GhostButton({ onClick, children, disabled, className = '' }: ButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`px-3.5 py-2 rounded-xl bg-white/6 hover:bg-white/12 text-[#C7C3B8] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

export type SlotEval = 'exact' | 'near' | 'miss';

/** Per plek: staat de speler op de juiste plek (exact), één ernaast (near) of verder (miss) */
export function evaluate(order: string[], correct: string[]): SlotEval[] {
  return order.map((id, i) => {
    const d = Math.abs(correct.indexOf(id) - i);
    return d === 0 ? 'exact' : d === 1 ? 'near' : 'miss';
  });
}

/**
 * Het design is getekend voor een scherm van ~1200 px breed. Op een tv vergroten we alles in dezelfde verhouding,
 * zodat het er van de bank hetzelfde uitziet. Geeft de zoomfactor en de hoogte (in CSS-px na zoom) terug.
 */
export function useTvZoom(designWidth = 1200): { zoom: number; height: number } {
  const calc = () => {
    // ook op hoogte: vraag en onthulling hebben ~670 px nodig, anders valt er onderaan iets weg (bv. browser niet op volledig scherm)
    const zoom = Math.min(2.2, Math.max(0.6, Math.min(window.innerWidth / designWidth, window.innerHeight / 670)));
    return { zoom, height: window.innerHeight / zoom };
  };
  const [state, setState] = useState(calc);
  useEffect(() => {
    const onResize = () => setState(calc());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  });
  return state;
}
