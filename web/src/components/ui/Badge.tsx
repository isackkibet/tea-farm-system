import type { ReactNode } from 'react';

type BadgeVariant = 'green' | 'blue' | 'amber' | 'red' | 'gray' | 'purple';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
}

const styles: Record<BadgeVariant, string> = {
  green: 'text-green-600',
  blue: 'text-blue-600',
  amber: 'text-amber-600',
  red: 'text-red-600',
  gray: 'text-gray-500',
  purple: 'text-purple-600',
};

export function Badge({ children, variant = 'gray' }: BadgeProps) {
  return (
    <span className={`text-xs font-medium ${styles[variant]}`}>
      {children}
    </span>
  );
}
