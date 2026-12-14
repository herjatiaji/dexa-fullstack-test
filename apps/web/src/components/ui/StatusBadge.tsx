import React from 'react';

type BadgeTone = 'green' | 'amber' | 'blue' | 'slate' | 'red' | 'teal';

const toneClasses: Record<BadgeTone, string> = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  blue: 'bg-sky-50 text-sky-700 border-sky-200',
  teal: 'bg-teal-50 text-teal-700 border-teal-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

const STATUS_MAP: Record<string, { label: string; tone: BadgeTone }> = {
  PRESENT: { label: 'Hadir (Tepat Waktu)', tone: 'green' },
  LATE: { label: 'Terlambat', tone: 'amber' },
  CHECKED_OUT: { label: 'Selesai', tone: 'blue' },
  ACTIVE: { label: 'Aktif', tone: 'green' },
  INACTIVE: { label: 'Nonaktif', tone: 'red' },
  ON_LEAVE: { label: 'Cuti', tone: 'amber' },
  HR_ADMIN: { label: 'Admin HRD', tone: 'teal' },
  EMPLOYEE: { label: 'Karyawan', tone: 'slate' },
};

export interface StatusBadgeProps {
  status: string;
  isLate?: boolean;
  label?: string;
  tone?: BadgeTone;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  isLate,
  label,
  tone,
}) => {
  const mapped = STATUS_MAP[status] || { label: status, tone: 'slate' as BadgeTone };
  let displayLabel = label || mapped.label;
  let displayTone = tone || mapped.tone;

  if (status === 'CHECKED_OUT' && isLate !== undefined && !label) {
    displayLabel = isLate ? 'Selesai (Terlambat)' : 'Selesai (Tepat Waktu)';
    displayTone = isLate ? 'amber' : 'blue';
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${toneClasses[displayTone]}`}
    >
      {displayLabel}
    </span>
  );
};
