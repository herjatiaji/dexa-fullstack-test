import React, { useEffect, useState } from 'react';
import { Calendar, Clock } from 'lucide-react';

export interface LiveClockProps {
  timezone?: string;
  variant?: 'default' | 'inverted';
}

export const LiveClock: React.FC<LiveClockProps> = ({
  timezone = 'Asia/Jakarta',
  variant = 'default',
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = new Intl.DateTimeFormat('id-ID', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(now);

  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    timeZone: timezone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  const isInverted = variant === 'inverted';

  return (
    <div className="flex flex-col gap-0.5">
      <div
        className={`flex items-baseline gap-2 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl phone-land:text-2xl ${
          isInverted ? 'text-white' : 'text-slate-900'
        }`}
      >
        <Clock
          className={`h-5 w-5 shrink-0 self-center sm:h-6 sm:w-6 ${
            isInverted ? 'text-sky-200' : 'text-brand-700'
          }`}
        />
        <span>{formattedTime}</span>
        <span
          className={`text-xs font-medium sm:text-sm ${
            isInverted ? 'text-sky-100/90' : 'text-slate-500'
          }`}
        >
          WIB
        </span>
      </div>
      <div
        className={`flex items-center gap-1.5 text-xs sm:text-sm ${
          isInverted ? 'text-sky-100' : 'text-slate-600'
        }`}
      >
        <Calendar
          className={`h-3.5 w-3.5 shrink-0 ${isInverted ? 'text-sky-200' : 'text-slate-400'}`}
        />
        <span>{formattedDate}</span>
      </div>
    </div>
  );
};
