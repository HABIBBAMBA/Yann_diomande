import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'gold' | 'ghost' | 'quiet';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface BaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

type ButtonAsButton = BaseProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> & {
    href?: undefined;
  };

type ButtonAsLink = BaseProps & {
  href: string;
  external?: boolean;
  ariaLabel?: string;
};

export type ButtonProps = ButtonAsButton | ButtonAsLink;

// Cibles tactiles >= 44px pour md/lg, 40px+ pour sm
const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-10 px-4 py-1.5 text-[11px]',
  md: 'min-h-11 px-6 py-2.5 text-xs',
  lg: 'min-h-12 px-8 py-3.5 text-xs',
};

function getVariantStyle(variant: ButtonVariant): React.CSSProperties {
  if (variant === 'gold') {
    return {
      background: 'var(--grad-gold)',
      color: 'var(--ink-950)',
      borderColor: 'rgba(247, 231, 180, 0.45)',
      boxShadow: 'var(--glow-gold)',
    };
  }
  if (variant === 'ghost') {
    return {
      backgroundColor: 'rgba(255, 255, 255, 0.04)',
      color: 'var(--text-primary)',
      borderColor: 'rgba(245, 242, 234, 0.18)',
      backdropFilter: 'blur(12px)',
    };
  }
  return {
    backgroundColor: 'transparent',
    color: 'var(--text-secondary)',
    borderColor: 'transparent',
  };
}

export function Button(props: ButtonProps) {
  const { variant = 'gold', size = 'md', className = '', children } = props;
  const baseClass = [
    'inline-flex items-center justify-center gap-2 rounded-full border font-semibold uppercase tracking-[0.14em]',
    'transition-[transform,opacity,border-color,color] duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)]',
    'hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
    SIZE_CLASSES[size],
    className,
  ].join(' ');

  const style = getVariantStyle(variant);

  if (props.href !== undefined) {
    if (props.external) {
      return (
        <a
          href={props.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={props.ariaLabel}
          className={baseClass}
          style={style}
        >
          {children}
        </a>
      );
    }
    return (
      <Link
        href={props.href}
        aria-label={props.ariaLabel}
        className={baseClass}
        style={style}
      >
        {children}
      </Link>
    );
  }

  const { variant: _v, size: _s, className: _c, children: _ch, ...rest } = props;
  void _v; void _s; void _c; void _ch;
  return (
    <button type={rest.type ?? 'button'} className={baseClass} style={style} {...rest}>
      {children}
    </button>
  );
}
