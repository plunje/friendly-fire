import { useEffect, useState } from 'react';

/** Tikt elke 200 ms; geeft de servertijd terug (eigen klok + verschil met de server) */
export function useServerNow(clockOffset: number): number {
  const [now, setNow] = useState(() => Date.now() + clockOffset);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now() + clockOffset), 200);
    setNow(Date.now() + clockOffset);
    return () => clearInterval(t);
  }, [clockOffset]);
  return now;
}

export function secondsLeft(deadline: number, now: number): number {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

/** Seconden over, aandeel van de tijd dat nog over is, en of het rood moet (≤ 5 s) */
export function useCountdown(startedAt: number, deadline: number, clockOffset: number) {
  const now = useServerNow(clockOffset);
  const left = secondsLeft(deadline, now);
  const fraction = Math.max(0, Math.min(1, (deadline - now) / (deadline - startedAt)));
  return { left, fraction, urgent: left <= 5 };
}

export function TimerBar({ fraction, urgent, thick = false }: { fraction: number; urgent: boolean; thick?: boolean }) {
  return (
    <div className={`${thick ? 'h-2' : 'h-1.5'} w-full rounded-full bg-white/8 overflow-hidden`}>
      <div
        className={`h-full transition-[width] duration-200 ease-linear ${urgent ? 'bg-rose-500' : 'bg-[#F2C94C]'}`}
        style={{ width: `${fraction * 100}%` }}
      />
    </div>
  );
}
