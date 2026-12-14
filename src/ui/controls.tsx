/** The small pieces screens are made of. */
import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { HiOutlineEye, HiOutlineEyeSlash } from 'react-icons/hi2';
import type { IconType } from 'react-icons';
import Mascot, { type Mood } from './Mascot';

export const Spinner = () => <span className="spinner" role="status" aria-label="Loading" />;

export function Button({ title, onClick, loading, disabled, icon: Icon, variant = 'primary', type = 'button' }: {
  title: string; onClick?: () => void; loading?: boolean; disabled?: boolean; icon?: IconType;
  /** quiet: grey, for a second choice. danger: red. */
  variant?: 'primary' | 'quiet' | 'danger';
  type?: 'button' | 'submit';
}) {
  return (
    <button type={type} className={`button ${variant}`} onClick={onClick} disabled={loading || disabled}>
      {loading ? <Spinner /> : <>{Icon && <Icon size={20} />}{title}</>}
    </button>
  );
}

export function Link({ title, onClick, icon: Icon, iconAfter }: {
  title: string; onClick: () => void; icon?: IconType; iconAfter?: boolean;
}) {
  const mark = Icon && <Icon size={18} />;
  return (
    <button type="button" className="link" onClick={onClick}>
      {!iconAfter && mark}{title}{iconAfter && mark}
    </button>
  );
}

export function Field({ label, error, password, onValue, onRevealChange, ...input }: {
  label: string; error?: string;
  /** Hidden text with an eye inside the field to reveal it. */
  password?: boolean;
  onValue: (value: string) => void;
  onRevealChange?: (revealed: boolean) => void;
} & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className={`box${error ? ' wrong' : ''}`}>
        <input id={id} {...input} type={password ? (revealed ? 'text' : 'password') : input.type ?? 'text'}
          autoCapitalize={password ? 'none' : input.autoCapitalize} aria-invalid={!!error}
          onChange={(e) => onValue(e.target.value)} />
        {password && (
          <button type="button" className="eye" aria-label={revealed ? 'Hide password' : 'Show password'}
            onClick={() => { setRevealed(!revealed); onRevealChange?.(!revealed); }}>
            {revealed ? <HiOutlineEyeSlash size={20} /> : <HiOutlineEye size={20} />}
          </button>
        )}
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export function Row({ title, sub, right, left, onClick, danger, bold }: {
  title: string; sub?: string; right?: string; left?: ReactNode;
  onClick?: () => void; danger?: boolean; bold?: boolean;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className={`row${danger ? ' danger' : ''}${bold ? ' bold' : ''}`} onClick={onClick}>
      {left}
      <span className="grow">
        <span className="row-title">{title}</span>
        {sub && <span className="row-sub">{sub}</span>}
      </span>
      {right && <span className="row-right">{right}</span>}
    </Tag>
  );
}

export function Chips<T extends string>({ options, value, onChange }: {
  options: { key: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <div className="choices" role="radiogroup">
      {options.map((o) => (
        <button key={o.key} type="button" role="radio" aria-checked={value === o.key} className="choice"
          onClick={() => onChange(o.key)}>{o.label}</button>
      ))}
    </div>
  );
}

/** The mascot, a headline and a line under it, in the middle of the screen. */
export function Notice({ mood, title, sub, height = 170 }: { mood: Mood; title?: string; sub?: string; height?: number }) {
  return (
    <div className="notice">
      <Mascot mood={mood} height={height} />
      {title && <h2>{title}</h2>}
      {sub && <p className="muted">{sub}</p>}
    </div>
  );
}

/** A panel sliding up from the bottom. The phone's Back button closes it. */
export function Sheet({ label, onClose, children }: {
  label: string; onClose: () => void;
  /** `close(then)` puts the sheet away and then does what was asked. */
  children: (close: (then?: () => void) => void) => ReactNode;
}) {
  const after = useRef<(() => void) | undefined>(undefined);
  const latest = useRef(onClose);
  useEffect(() => { latest.current = onClose; });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Its own history entry, so that Back closes the sheet and not the screen.
    if (!history.state?.sheet) history.pushState({ ...history.state, sheet: true }, '');
    ref.current?.focus();
    const popped = () => { latest.current(); after.current?.(); };
    window.addEventListener('popstate', popped);
    return () => window.removeEventListener('popstate', popped);
  }, []);

  const close = (then?: () => void) => { after.current = then; history.back(); };

  return (
    <div className="sheet-wrap" onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
      <button type="button" className="shade" aria-label="Close" onClick={() => close()} />
      <div ref={ref} className="sheet" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        {/* close only touches its ref when tapped. */}
        {/* eslint-disable-next-line react-hooks/refs */}
        {children(close)}
      </div>
    </div>
  );
}
