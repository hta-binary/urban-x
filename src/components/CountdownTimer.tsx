import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface CountdownTimerProps {
  endsAt: string | null | undefined;
  className?: string;
  compact?: boolean;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  total: number;
}

function calculateTimeLeft(endsAt: string): TimeLeft {
  const diff = Math.max(0, new Date(endsAt).getTime() - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, total: diff };
}

export default function CountdownTimer({ endsAt, className = '', compact = false }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(() =>
    endsAt ? calculateTimeLeft(endsAt) : null
  );

  useEffect(() => {
    if (!endsAt) {
      setTimeLeft(null);
      return;
    }
    setTimeLeft(calculateTimeLeft(endsAt));
    const interval = setInterval(() => {
      const tl = calculateTimeLeft(endsAt);
      setTimeLeft(tl);
      if (tl.total <= 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [endsAt]);

  if (!endsAt || !timeLeft) return null;
  if (timeLeft.total <= 0) {
    return (
      <div className={`inline-flex items-center gap-1 px-2 py-0.5 bg-zinc-100 border border-zinc-200 rounded text-[9px] font-mono font-bold text-zinc-500 uppercase tracking-wider ${className}`}>
        <Clock className="w-3 h-3" /> Offer expired
      </div>
    );
  }

  // Compact mode: just HH:MM:SS
  if (compact) {
    const pad = (n: number) => String(n).padStart(2, '0');
    return (
      <div className={`inline-flex items-center gap-1 px-2 py-1 bg-red-600 text-white rounded text-[10px] font-mono font-black tracking-wider shadow-sm ${className}`}>
        <Clock className="w-3 h-3" />
        {timeLeft.days > 0 && <span>{timeLeft.days}d </span>}
        <span>{pad(timeLeft.hours)}:{pad(timeLeft.minutes)}:{pad(timeLeft.seconds)}</span>
      </div>
    );
  }

  // Full mode: 4 boxes
  return (
    <div className={`inline-flex flex-col gap-1 ${className}`}>
      <span className="text-[9px] font-mono uppercase tracking-widest text-zinc-400 font-bold flex items-center gap-1">
        <Clock className="w-3 h-3 text-red-500" /> Ends in
      </span>
      <div className="inline-flex items-center gap-1.5">
        {timeLeft.days > 0 && (
          <TimeBox value={timeLeft.days} label="d" />
        )}
        <TimeBox value={timeLeft.hours} label="h" />
        <TimeBox value={timeLeft.minutes} label="m" />
        <TimeBox value={timeLeft.seconds} label="s" />
      </div>
    </div>
  );
}

function TimeBox({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center bg-zinc-900 text-white rounded-md px-1.5 py-0.5 min-w-[28px]">
      <span className="text-xs font-mono font-black leading-none">
        {String(value).padStart(2, '0')}
      </span>
      <span className="text-[7px] uppercase tracking-wider text-zinc-400 font-bold leading-none mt-0.5">
        {label}
      </span>
    </div>
  );
}
