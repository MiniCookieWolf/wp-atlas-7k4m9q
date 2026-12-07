import { useEffect, useState, type ReactNode } from 'react';
import { assetUrl } from '../../data/loader';
import type { BodySystem } from '../../data/types';
import { goBack } from '../../game/scenes/flow';
import { useSettings } from '../../state';

const CB_STORAGE_KEY = 'wanderpaw.colorBlindSafe';
const cbListeners = new Set<(v: boolean) => void>();

export function getColorBlindSafe(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(CB_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setColorBlindSafe(enabled: boolean): void {
  try {
    window.localStorage.setItem(CB_STORAGE_KEY, String(enabled));
  } catch {
    /* ignore */
  }
  cbListeners.forEach((fn) => fn(enabled));
}

export function useColorBlindSafe(): [boolean, (v: boolean) => void] {
  const [enabled, setEnabled] = useState<boolean>(getColorBlindSafe);
  useEffect(() => {
    const fn = (v: boolean) => setEnabled(v);
    cbListeners.add(fn);
    return () => {
      cbListeners.delete(fn);
    };
  }, []);
  return [enabled, setColorBlindSafe];
}

export const SYSTEM_META: Record<
  BodySystem,
  { label: string; color: string; cbColor: string; symbol: string }
> = {
  digestive: { label: 'Digestive', color: '#E88B7D', cbColor: '#E69F00', symbol: '◎' },
  respiratory: { label: 'Respiratory', color: '#F09CA8', cbColor: '#56B4E9', symbol: '◈' },
  circulatory: { label: 'Circulatory', color: '#C73642', cbColor: '#D55E00', symbol: '♥' },
  nervous: { label: 'Nervous', color: '#F2D15B', cbColor: '#F0E442', symbol: '✦' },
  skeletal: { label: 'Skeletal', color: '#EFE8D8', cbColor: '#F5F5F5', symbol: '◆' },
  muscular: { label: 'Muscular', color: '#B84C4C', cbColor: '#CC79A7', symbol: '▤' },
  endocrine: { label: 'Endocrine', color: '#D98C3E', cbColor: '#009E73', symbol: '●' },
  lymphatic: { label: 'Lymphatic', color: '#74B87E', cbColor: '#0072B2', symbol: '⬢' },
  urinary: { label: 'Urinary', color: '#D9AD4E', cbColor: '#999999', symbol: '◐' },
  integumentary: { label: 'Integumentary', color: '#D4622A', cbColor: '#A65628', symbol: '▦' },
  reproductive: { label: 'Reproductive', color: '#B57C99', cbColor: '#882255', symbol: '◇' },
};

export function getSystemColor(system: BodySystem, colorBlindSafe: boolean): string {
  const m = SYSTEM_META[system];
  return colorBlindSafe ? m.cbColor : m.color;
}

export interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'onCard' | 'danger';
  size?: 'md' | 'lg';
  fullWidth?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit';
  ariaLabel?: string;
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  disabled = false,
  type = 'button',
  ariaLabel,
}: ButtonProps) {
  const variantClass = variant === 'onCard' ? 'wp-btn--on-card' : `wp-btn--${variant}`;
  return (
    <button
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
      className={`wp-btn ${variantClass}${size === 'lg' ? ' wp-btn--lg' : ''}${fullWidth ? ' wp-btn--full' : ''}`}
    >
      {children}
    </button>
  );
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`wp-panel ${className}`.trim()}>{children}</section>;
}

export function Card({ children, muted = false, className = '' }: { children: ReactNode; muted?: boolean; className?: string }) {
  return <article className={`wp-card${muted ? ' wp-card--muted' : ''} ${className}`.trim()}>{children}</article>;
}

export function Slider({
  label,
  hint,
  value,
  min = 0,
  max = 1,
  step = 0.05,
  formatValue,
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  formatValue?: (v: number) => string;
  onChange: (v: number) => void;
}) {
  const display = formatValue ? formatValue(value) : `${Math.round(value * 100)}%`;
  return (
    <div className="wp-row">
      <div className="wp-row__label">
        <span className="wp-row__title">{label}</span>
        {hint && <span className="wp-row__hint">{hint}</span>}
      </div>
      <div className="wp-slider-wrap">
        <input
          type="range"
          className="wp-slider"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <span className="wp-tabular" style={{ minWidth: 46, textAlign: 'right', fontSize: '0.88em' }}>
          {display}
        </span>
      </div>
    </div>
  );
}

export function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="wp-row">
      <div className="wp-row__label">
        <span className="wp-row__title">{label}</span>
        {hint && <span className="wp-row__hint">{hint}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`wp-toggle${checked ? ' wp-toggle--on' : ''}`}
        onClick={() => onChange(!checked)}
      >
        <span className="wp-toggle__track">
          <span className="wp-toggle__thumb" />
        </span>
      </button>
    </div>
  );
}

export function Modal({
  open,
  title,
  wide = false,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  wide?: boolean;
  children: ReactNode;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="wp-modal-backdrop" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className={`wp-card wp-modal${wide ? ' wp-modal--wide' : ''}`} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: '0 0 8px', fontFamily: 'var(--wp-font-display)' }}>{title}</h3>
        {children}
      </div>
    </div>
  );
}

export function ScreenShell({
  title,
  subtitle,
  showBack = true,
  center = false,
  rightAction,
  children,
}: {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  center?: boolean;
  rightAction?: ReactNode;
  children: ReactNode;
}) {
  const textScale = useSettings((s) => s.textScale);
  const [cbSafe] = useColorBlindSafe();
  return (
    <main
      className="wp-screen"
      data-cb={cbSafe ? 'true' : undefined}
      style={{ ['--wp-text-scale' as string]: String(textScale) }}
    >
      <div className={`wp-screen-inner${center ? ' wp-screen-inner--center' : ''}`}>
        {(title || showBack || rightAction) && (
          <header className="wp-topbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {showBack && (
                <Button variant="secondary" onClick={() => goBack()} ariaLabel="Back">
                  ← Back
                </Button>
              )}
              {title && (
                <div style={{ textAlign: 'left' }}>
                  <h1 className="wp-title">{title}</h1>
                  {subtitle && <p className="wp-subtitle">{subtitle}</p>}
                </div>
              )}
            </div>
            {rightAction}
          </header>
        )}
        {children}
      </div>
    </main>
  );
}

export function LoadingSplash({ message = 'Loading…' }: { message?: string }) {
  return (
    <div className="wp-loading-splash" role="status" aria-live="polite">
      <img src={assetUrl('ui/loading.webp')} alt="Wanderpaw Omnibus loading illustration" className="wp-loading-splash__img" />
      <p className="wp-loading-splash__text">{message}</p>
    </div>
  );
}
