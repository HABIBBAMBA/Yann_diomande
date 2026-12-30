import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  glow?: boolean;
  active?: boolean;
  shine?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const PAD: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

export function Card({
  glow = false,
  active = false,
  shine = false,
  padding = 'md',
  className = '',
  style,
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        'surface-card rounded-[var(--radius-lg)]',
        shine ? 'card-shine-host' : '',
        PAD[padding],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        borderColor: active ? 'var(--theme-border-strong)' : 'var(--theme-border)',
        boxShadow: glow || active ? 'var(--glow-accent), var(--shadow-card)' : 'var(--shadow-card)',
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
}
