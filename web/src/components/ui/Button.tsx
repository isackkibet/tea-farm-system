import type { ReactNode, ButtonHTMLAttributes } from 'react';
import { Link } from 'react-router';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-tea-600 text-white hover:bg-tea-700 shadow-sm',
  secondary: 'bg-tea-50 text-tea-700 hover:bg-tea-100',
  outline: 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50',
  ghost: 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
  danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
};

interface BaseProps {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  fullWidth?: boolean;
}

interface ButtonProps extends BaseProps, Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof BaseProps> {
  href?: undefined;
}

interface LinkButtonProps extends BaseProps {
  href: string;
  disabled?: boolean;
}

type Props = ButtonProps | LinkButtonProps;

export function Button({ children, variant = 'primary', size = 'md', className = '', fullWidth, ...props }: Props) {
  const base = `inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tea-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60`;
  const cls = `${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`;

  if ('href' in props && props.href !== undefined) {
    const { href, disabled, ...rest } = props as LinkButtonProps;
    return (
      <Link to={href} className={cls} aria-disabled={disabled} {...(rest as object)}>
        {children}
      </Link>
    );
  }

  const { ...btnProps } = props as ButtonProps;
  return (
    <button className={cls} {...btnProps}>
      {children}
    </button>
  );
}
