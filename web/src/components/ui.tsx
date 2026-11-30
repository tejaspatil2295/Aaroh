import clsx, { type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { Check, Star, X } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { haptic } from "../lib/motion";

export const cx = (...c: ClassValue[]) => twMerge(clsx(c));

export type Hue = "plan" | "ai" | "money" | "invest" | "fitness" | "learn" | "work" | "journal" | "travel" | "movies" | "books" | "accent";

/* ---------------------------------------------------------------- surfaces */

/**
 * Card: neutral container. Pass `hue` to make it a tinted bento tile, `onClick` to make
 * the whole card interactive (hover lift, press squash).
 */
export function Card({
  children,
  className,
  title,
  action,
  pad = true,
  hue,
  icon,
  onClick,
  style,
  innerRef,
}: {
  children?: ReactNode;
  className?: string;
  title?: ReactNode;
  action?: ReactNode;
  pad?: boolean;
  hue?: Hue;
  icon?: ReactNode;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  style?: CSSProperties;
  innerRef?: React.Ref<HTMLElement>;
}) {
  return (
    <section
      ref={innerRef as any}
      style={style}
      onClick={onClick}
      className={cx(hue ? `tile hue-${hue}` : "card", onClick && "interactive", pad && "p-4 sm:p-5", className)}
    >
      {(title || action) && (
        <div className={cx("mb-3 flex items-center justify-between gap-2", !pad && "px-4 pt-4 sm:px-5")}>
          {title && (
            <h2 className="flex min-w-0 items-center gap-2 text-[13px] font-semibold text-ink-2">
              {icon && <span className={cx("grid size-6 shrink-0 place-items-center rounded-lg", hue ? "bg-hue/15 text-hue" : "bg-surface-2 text-ink-2")}>{icon}</span>}
              <span className="truncate">{title}</span>
            </h2>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/* ---------------------------------------------------------------- buttons */

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" | "soft"; size?: "sm" | "md" | "lg"; loading?: boolean; icon?: ReactNode };
export function Button({ variant = "secondary", size = "md", loading, icon, className, children, disabled, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        "press relative inline-flex items-center justify-center gap-1.5 rounded-xl font-medium select-none disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "h-8 px-3 text-[13px]" : size === "lg" ? "h-12 px-5 text-[15px]" : "h-10 px-4 text-sm",
        variant === "primary" && "bg-accent text-accent-ink shadow-[0_6px_16px_-8px_var(--accent)] hover:brightness-110",
        variant === "secondary" && "border border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-2",
        variant === "soft" && "bg-accent-soft text-accent hover:brightness-95 dark:hover:brightness-125",
        variant === "ghost" && "text-ink-2 hover:bg-surface-2 hover:text-ink",
        variant === "danger" && "bg-bad text-white hover:brightness-110",
        className,
      )}
    >
      {loading ? <Dots /> : icon}
      {children}
    </button>
  );
}

export function IconButton({ label, children, onClick, className, active }: { label: string; children: ReactNode; onClick?: (e: React.MouseEvent) => void; className?: string; active?: boolean }) {
  return (
    <button aria-label={label} title={label} onClick={onClick} aria-pressed={active} className={cx("press grid size-9 place-items-center rounded-xl text-ink-3 hover:bg-surface-2 hover:text-ink", active && "text-accent", className)}>
      {children}
    </button>
  );
}

/* ---------------------------------------------------------------- form fields */

const fieldCls =
  "w-full rounded-xl border border-line bg-surface px-3 text-[15px] text-ink placeholder:text-ink-3 outline-none transition-[border-color,box-shadow] duration-200 hover:border-line-strong focus:border-accent focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--accent)_18%,transparent)] sm:text-sm";
export const Input = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(fieldCls, "h-11 sm:h-10", className)} />;
export const Textarea = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx(fieldCls, "min-h-[96px] py-2.5", className)} />;
export const Select = ({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...p} className={cx(fieldCls, "h-11 pr-8 sm:h-10", className)}>
    {children}
  </select>
);

export function Field({ label, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 block text-[13px] font-medium text-ink-2">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-3">{hint}</span>}
    </label>
  );
}

/* ---------------------------------------------------------------- sheet / dialog */

/**
 * Bottom sheet on phones, centred dialog on larger screens. With `morph`, the panel is the
 * target of a shared-element transition (see lib/motion.ts) instead of sliding in.
 */
export function Modal({ open, onClose, title, children, wide, morph, bare }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; morph?: boolean; bare?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="backdrop-in absolute inset-0 bg-[var(--scrim)] backdrop-blur-[3px]" onClick={onClose} />
      <div
        style={morph ? { viewTransitionName: "morph" } : undefined}
        className={cx(
          "relative max-h-[92vh] w-full overflow-y-auto overscroll-contain rounded-t-[28px] border border-line bg-surface shadow-[var(--shadow-3)] sm:rounded-[28px] safe-bottom",
          !morph && "sheet-in",
          bare ? "" : "p-5 sm:p-6",
          wide ? "sm:max-w-2xl" : "sm:max-w-lg",
        )}
      >
        {!bare && (
          <>
            <div className="grabber sm:hidden" />
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-display text-xl font-medium">{title}</h3>
              <button onClick={onClose} className="press grid size-9 place-items-center rounded-full bg-surface-2 text-ink-2 hover:text-ink" aria-label="Close">
                <X className="size-[18px]" />
              </button>
            </div>
          </>
        )}
        {children}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- small pieces */

const tones: Record<string, string> = {
  neutral: "bg-surface-2 text-ink-2",
  accent: "bg-accent-soft text-accent",
  good: "bg-good/12 text-good",
  warn: "bg-warn/14 text-warn",
  bad: "bg-bad/12 text-bad",
  hue: "bg-hue/14 text-hue",
};
export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: keyof typeof tones | string; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap capitalize", tones[tone] ?? tones.neutral, className)}>{children}</span>;
}

/** Progress bar. Animates with transform: scaleX (GPU) and glows briefly when the value goes up. */
export function Progress({ value, tone = "accent", className, hue }: { value: number; tone?: "accent" | "good" | "warn" | "bad"; className?: string; hue?: Hue }) {
  const v = Math.max(0, Math.min(1, value || 0));
  const prev = useRef(v);
  const [bump, setBump] = useState(false);
  useEffect(() => {
    if (v > prev.current) {
      setBump(true);
      const t = setTimeout(() => setBump(false), 600);
      prev.current = v;
      return () => clearTimeout(t);
    }
    prev.current = v;
  }, [v]);
  const color = hue ? undefined : { accent: "var(--accent)", good: "var(--good)", warn: "var(--warn)", bad: "var(--bad)" }[tone];
  return (
    <div className={cx("bar", hue && `hue-${hue}`, bump && "bumped", className)} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)}>
      <i style={{ transform: `scaleX(${v})`, ...(color ? { background: color } : {}) }} />
    </div>
  );
}

export function Ring({ value, size = 96, stroke = 8, children, color = "var(--accent)" }: { value: number; size?: number; stroke?: number; children?: ReactNode; color?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value || 0));
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="color-mix(in oklab, var(--ink) 8%, transparent)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: "stroke-dashoffset var(--dur-sheet) var(--spring-settle)" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/** A number that slides up when it changes. */
export function Ticker({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex overflow-hidden", className)}>
      <span key={String(children)} className="tick">
        {children}
      </span>
    </span>
  );
}

export function Stat({ label, value, sub, icon, hue, onClick, className }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; hue?: Hue; onClick?: () => void; className?: string }) {
  return (
    <div onClick={onClick} className={cx(hue ? `tile hue-${hue}` : "card", "lift p-4", onClick && "interactive", className)}>
      <div className="flex items-center gap-2 text-[12px] font-medium text-ink-2">
        {icon && <span className={cx("grid size-6 place-items-center rounded-lg", hue ? "bg-hue/15 text-hue" : "bg-surface-2")}>{icon}</span>}
        {label}
      </div>
      <div className="mt-2.5 text-[22px] leading-none font-semibold tracking-tight tabular-nums">
        <Ticker>{value}</Ticker>
      </div>
      {sub && <div className="mt-1.5 text-xs text-ink-3">{sub}</div>}
    </div>
  );
}

export function Empty({ title, hint, action, icon }: { title: string; hint?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong/70 px-4 py-9 text-center">
      {icon && <div className="mb-3 grid size-11 place-items-center rounded-2xl bg-hue/12 text-hue">{icon}</div>}
      <p className="text-sm font-medium text-ink">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-3">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Segmented tabs with a pill that glides to the active tab (transform only). */
export function Tabs<T extends string>({ tabs, value, onChange, className }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = wrap.current?.querySelector<HTMLElement>(`[data-tab="${value}"]`);
      if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [value, tabs.length]);
  return (
    <div ref={wrap} className={cx("no-scrollbar relative -mx-1 flex gap-1 overflow-x-auto px-1 py-1", className)} role="tablist">
      <div className="relative flex gap-1 rounded-2xl bg-surface-2/80 p-1">
        {pill && <span aria-hidden className="nav-pill absolute top-1 bottom-1 left-0 w-[100px] rounded-xl bg-surface shadow-[var(--shadow-1)]" style={{ transform: `translateX(${pill.x}px) scaleX(${pill.w / 100})` }} />}
        {tabs.map((t) => (
          <button
            key={t.id}
            data-tab={t.id}
            role="tab"
            aria-selected={value === t.id}
            onClick={() => onChange(t.id)}
            className={cx("press relative z-10 h-8 shrink-0 rounded-xl px-3.5 text-[13px] font-medium", value === t.id ? "text-ink" : "text-ink-3 hover:text-ink-2")}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, eyebrow, icon, hue }: { title: string; subtitle?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode; icon?: ReactNode; hue?: Hue }) {
  return (
    <div className={cx("mb-6 flex flex-wrap items-end justify-between gap-3", hue && `hue-${hue}`)}>
      <div className="min-w-0">
        {(eyebrow || icon) && (
          <div className="mb-1.5 flex items-center gap-2 text-[12px] font-semibold tracking-wide text-hue uppercase">
            {icon}
            {eyebrow}
          </div>
        )}
        <h1 className="font-display text-[30px] leading-[1.1] font-medium text-ink sm:text-[34px]">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-ink-3">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Busy indicator for buttons and inline text: three soft dots (opacity only). Pages use skeletons. */
export function Dots({ className }: { className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-[3px]", className)} aria-label="Working">
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-[5px] animate-pulse rounded-full bg-current" style={{ animationDelay: `${i * 150}ms`, animationDuration: "900ms" }} />
      ))}
    </span>
  );
}
/** Kept for older call sites; renders the dots, not a spinner. */
export const Spinner = Dots;

export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div className={cx("skeleton", className)} style={style} />;
}

/** Skeletons shaped like the content they stand in for. */
export function Loading({ variant = "page" }: { variant?: "page" | "list" | "inline" | "grid" | "text" }) {
  if (variant === "inline" || variant === "text")
    return (
      <div className="space-y-2 py-2" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-3.5 w-11/12 rounded-md" />
        <Skeleton className="h-3.5 w-9/12 rounded-md" />
        <Skeleton className="h-3.5 w-10/12 rounded-md" />
      </div>
    );
  if (variant === "list") {
    return (
      <div className="space-y-3 py-1" aria-busy="true" aria-label="Loading">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3" style={{ opacity: 1 - i * 0.16 }}>
            <Skeleton className="size-6 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-2/3 rounded-md" />
              <Skeleton className="h-2.5 w-1/3 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (variant === "grid")
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-busy="true" aria-label="Loading">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Skeleton key={i} className="aspect-[4/5] rounded-[22px]" />)}
      </div>
    );
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-10 w-64 rounded-xl" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Skeleton className="col-span-2 row-span-2 h-[220px] rounded-[22px] lg:h-auto" />
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[104px] rounded-[22px]" />)}
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <Skeleton className="h-64 rounded-[22px] lg:col-span-2" />
        <Skeleton className="h-64 rounded-[22px]" />
      </div>
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  return <p className="fade-in rounded-xl bg-bad/10 px-3 py-2 text-sm text-bad">{(error as Error).message || "Something went wrong"}</p>;
}

/* ---------------------------------------------------------------- micro-interactions */

const SPARKS = [0, 60, 120, 180, 240, 300];
/**
 * Round completion check. Completing pops the tick on a spring, sends a ring and six sparks
 * outward and gives a short haptic tap. Un-completing is quiet.
 */
export function CompleteCheck({ done, onToggle, label, size = 22 }: { done: boolean; onToggle: () => void; label: string; size?: number }) {
  const [pop, setPop] = useState(false);
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const shown = optimistic ?? done;
  useEffect(() => setOptimistic(null), [done]);
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={shown}
      data-done={shown}
      data-pop={pop}
      onClick={(e) => {
        e.stopPropagation();
        if (!shown) {
          setPop(true);
          haptic(12);
          setTimeout(() => setPop(false), 400);
        }
        setOptimistic(!shown);
        onToggle();
      }}
      className="check press shrink-0"
      style={{ width: size, height: size }}
    >
      {SPARKS.map((a) => (
        <span key={a} className="spark" style={{ ["--a" as any]: `${a}deg` }} />
      ))}
      <Check style={{ width: size * 0.6, height: size * 0.6 }} strokeWidth={3.2} />
    </button>
  );
}

/** 1–5 rating. Read-only when no onChange. */
export function Stars({ value, onChange, size = 16, className }: { value?: number | null; onChange?: (v: number | null) => void; size?: number; className?: string }) {
  const v = value || 0;
  return (
    <span className={cx("inline-flex items-center gap-0.5", className)} role={onChange ? "radiogroup" : "img"} aria-label={`${v} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const on = n <= v;
        const star = <Star style={{ width: size, height: size }} className={cx("transition-transform duration-200", on ? "fill-glow text-glow" : "text-line-strong")} strokeWidth={1.8} />;
        return onChange ? (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={n === v}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            className="press p-0.5"
            onClick={() => {
              haptic(6);
              onChange(n === v ? null : n);
            }}
          >
            {star}
          </button>
        ) : (
          <span key={n}>{star}</span>
        );
      })}
    </span>
  );
}

export function Chip({ active, children, onClick, className }: { active?: boolean; children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx("press inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium", active ? "border-transparent bg-ink text-bg" : "border-line bg-surface text-ink-2 hover:border-line-strong", className)}
    >
      {children}
    </button>
  );
}
