import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  icon?: ReactNode;
  accent?: 'green' | 'blue' | 'amber' | 'red';
}

const accents = {
  green: 'bg-tea-50 text-tea-700',
  blue: 'bg-blue-50 text-blue-700',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-red-50 text-red-700',
};

export function StatCard({ label, value, sub, icon, accent = 'green' }: StatCardProps) {
  return (
    <div className="rounded-xl bg-white p-5">
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">{label}</p>
        {icon && (
          <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm ${accents[accent]}`}>
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-gray-400">{sub}</p>}
    </div>
  );
}
