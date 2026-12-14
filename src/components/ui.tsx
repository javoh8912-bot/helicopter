import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

/* ------------------------------------------------------------------ */
/* ICONS — hand-drawn SVG set, original shapes                         */
/* ------------------------------------------------------------------ */
export type IconName =
  | "gun" | "missile" | "special" | "flare" | "boost" | "pause" | "play" | "back" | "close"
  | "coins" | "gems" | "star" | "lock" | "check" | "chevron" | "crosshair" | "radar"
  | "heart" | "shield" | "engine" | "trophy" | "medal" | "skull" | "globe" | "brush"
  | "cart" | "settings" | "plane" | "map" | "calendar" | "file" | "sound" | "vibrate"
  | "eye" | "warning" | "target" | "bomb" | "flame" | "users" | "refresh" | "joystick"
  | "tilt" | "info" | "home" | "bolt" | "arrow" | "compass" | "flag" | "layers";

const paths: Record<IconName, ReactNode> = {
  gun: <><circle cx="12" cy="12" r="7.5" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /><circle cx="12" cy="12" r="1.6" /></>,
  missile: <><path d="M14 3c3 2 5 5 5 9l-5 5-4-4 4-10Z" /><path d="m10 13-4 1-2 5 5-2 1-4Z" /><circle cx="15.5" cy="8.5" r="1" /></>,
  special: <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />,
  flare: <><path d="M12 3c3 4 6 6 6 10a6 6 0 0 1-12 0c0-3 2-4 3-7 1 3 3 3 3 7Z" /><path d="M3 21h18" /></>,
  boost: <><path d="m4 6 6 6-6 6M12 6l6 6-6 6" /></>,
  pause: <><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></>,
  play: <path d="M7 4v16l13-8L7 4Z" />,
  back: <path d="M15 4 7 12l8 8M7 12h14" />,
  close: <path d="M5 5l14 14M19 5 5 19" />,
  coins: <><circle cx="12" cy="12" r="9" /><path d="M14.5 9a3 3 0 1 0 0 6M9 10h5M9 14h5" /></>,
  gems: <><path d="m12 2 8 6-8 14L4 8l8-6Z" /><path d="M4 8h16M9 8l3 14M15 8l-3 14" /></>,
  star: <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9 2.9-6Z" />,
  lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 15v2" /></>,
  check: <path d="m4 12 5 5L20 6" />,
  chevron: <path d="m9 4 8 8-8 8" />,
  crosshair: <><circle cx="12" cy="12" r="8" /><path d="M12 1v5M12 18v5M1 12h5M18 12h5" /><circle cx="12" cy="12" r="2" /></>,
  radar: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><path d="M12 12 19 5M12 3v2M3 12h2M12 19v2M19 12h2" /></>,
  heart: <path d="M12 21S3 14.5 3 8.8A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 9 2.8C21 14.5 12 21 12 21Z" />,
  shield: <><path d="M12 2 20 6v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4Z" /><path d="m8.5 12 2.5 2.5 4.5-5" /></>,
  engine: <><circle cx="12" cy="12" r="9" /><path d="M12 12c0-4 3-6 7-5-1 4-3 6-7 5Zm0 0c-4 0-6 3-5 7 4-1 6-3 5-7Zm0 0c0 4-3 6-7 5 1-4 3-6 7-5Z" /></>,
  trophy: <><path d="M8 3h8v5a4 4 0 0 1-8 0V3Z" /><path d="M8 5H4v2a3 3 0 0 0 4 3M16 5h4v2a3 3 0 0 1-4 3M12 12v5M8 21h8M9 21c0-2 1-4 3-4s3 2 3 4" /></>,
  medal: <><circle cx="12" cy="15" r="6" /><path d="m8 3 3 5M16 3l-3 5M12 12v6M9 15h6" /></>,
  skull: <><path d="M5 11a7 7 0 1 1 14 0v4l-2 1v3H7v-3l-2-1v-4Z" /><circle cx="9" cy="11" r="1.5" /><circle cx="15" cy="11" r="1.5" /><path d="M10 16h4" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
  brush: <><path d="m14 4 6 6-8 8-4-4 6-10Z" /><path d="M8 14c-3 0-4 2-4 6 4 0 6-1 6-4" /></>,
  cart: <><path d="M3 4h3l2 12h11l2-8H6" /><circle cx="9" cy="20" r="1.4" /><circle cx="17" cy="20" r="1.4" /></>,
  settings: <><circle cx="12" cy="12" r="3.2" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></>,
  plane: <><path d="M12 2c1.5 3 2 6 2 9l6 3v2l-6-1v4l2 2v1l-4-1-4 1v-1l2-2v-4l-6 1v-2l6-3c0-3 .5-6 2-9Z" /></>,
  map: <><path d="M9 3 3 6v15l6-3 6 3 6-3V3l-6 3-6-3Z" /><path d="M9 3v15M15 6v15" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18M8 14h2M14 14h2M8 18h2M14 18h2" /></>,
  file: <><path d="M6 2h8l4 4v16H6V2Z" /><path d="M14 2v5h5M9 12h6M9 16h6" /></>,
  sound: <><path d="M4 9h4l5-4v14l-5-4H4V9Z" /><path d="M17 8a5 5 0 0 1 0 8M20 5a9 9 0 0 1 0 14" /></>,
  vibrate: <><rect x="8" y="4" width="8" height="16" rx="2" /><path d="M3 8v8M21 8v8M5 10v4M19 10v4" /></>,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="3" /></>,
  warning: <><path d="M12 2 22 21H2L12 2Z" /><path d="M12 8v6M12 18h.01" /></>,
  target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><path d="M12 1v4M12 19v4M1 12h4M19 12h4" /></>,
  bomb: <><circle cx="12" cy="14" r="7" /><path d="M12 7V4M12 4h4M16 5l2-2M9 14h.01M15 14h.01" /></>,
  flame: <path d="M12 2c4 5 7 7 7 12a7 7 0 0 1-14 0c0-3 2-5 3-8 1 3 2 4 4 4 0-3 0-6 0-8Z" />,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2 21c0-4 3-6 7-6s7 2 7 6" /><path d="M16 5a3 3 0 0 1 0 6M18 15c2.5.6 4 2.4 4 6" /></>,
  refresh: <><path d="M20 11a8 8 0 1 0-2 6" /><path d="M20 4v7h-7" /></>,
  joystick: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" /><path d="M12 3v6M3 12h6" /></>,
  tilt: <><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M3 7v10M21 7v10M12 18h.01" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7h.01" /></>,
  home: <path d="M3 11 12 3l9 8v10h-6v-6H9v6H3V11Z" />,
  bolt: <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />,
  arrow: <path d="M12 20V4M5 11l7-7 7 7" />,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></>,
  flag: <><path d="M5 21V3M5 4h13l-2 4 2 4H5" /></>,
  layers: <><path d="m12 2 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 17l9 5 9-5" /></>,
};

export function Icon({ name, className, strokeWidth = 1.7, size }: { name: IconName; className?: string; strokeWidth?: number; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={cn("h-5 w-5", className)} style={size ? { width: size, height: size } : undefined} aria-hidden>
      {paths[name]}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* BUTTONS                                                             */
/* ------------------------------------------------------------------ */
type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "success" | "outline";
export function Btn({
  children, onClick, variant = "primary", size = "md", className, disabled, icon, iconRight, full, title,
}: {
  children?: ReactNode; onClick?: () => void; variant?: BtnVariant; size?: "xs" | "sm" | "md" | "lg";
  className?: string; disabled?: boolean; icon?: IconName; iconRight?: IconName; full?: boolean; title?: string;
}) {
  const variants: Record<BtnVariant, string> = {
    primary: "bg-gradient-to-b from-ember to-flame text-[#1a0d02] border-flame/60 shadow-[0_8px_26px_-10px_rgba(255,122,26,0.85)] hover:brightness-110 active:brightness-95",
    secondary: "bg-navy-2/90 text-ice border-steel hover:bg-steel/70",
    ghost: "bg-white/[0.03] text-mist border-white/10 hover:bg-white/[0.08] hover:text-ice",
    outline: "bg-transparent text-flame border-flame/50 hover:bg-flame/10",
    danger: "bg-danger/15 text-danger border-danger/50 hover:bg-danger/25",
    success: "bg-toxic/15 text-toxic border-toxic/40 hover:bg-toxic/25",
  };
  const sizes = {
    xs: "text-[10px] px-2.5 py-1 gap-1 tracking-[0.14em]",
    sm: "text-[11px] px-3 py-1.5 gap-1.5 tracking-[0.12em]",
    md: "text-xs px-4 py-2.5 gap-2 tracking-[0.14em]",
    lg: "text-sm px-6 py-3.5 gap-2.5 tracking-[0.16em]",
  };
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "clip-btn inline-flex items-center justify-center border font-display font-semibold uppercase transition-all duration-150 select-none active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40",
        variants[variant], sizes[size], full && "w-full", className,
      )}
    >
      {icon && <Icon name={icon} className={size === "lg" ? "h-5 w-5" : size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />}
      {children}
      {iconRight && <Icon name={iconRight} className={size === "lg" ? "h-5 w-5" : "h-4 w-4"} />}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* SURFACES                                                            */
/* ------------------------------------------------------------------ */
export function Panel({ children, className, flat }: { children: ReactNode; className?: string; flat?: boolean }) {
  return <div className={cn(flat ? "panel-flat" : "panel", "rounded-xl", className)}>{children}</div>;
}

export function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 font-display text-[10px] font-semibold uppercase tracking-[0.28em] text-flame", className)}>
      <span className="h-1.5 w-1.5 rotate-45 bg-flame" />
      {children}
    </div>
  );
}

export function PageTitle({ kicker, title, sub, right }: { kicker: string; title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <Kicker>{kicker}</Kicker>
        <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.06em] text-ice sm:text-3xl">{title}</h1>
        {sub && <p className="mt-1 max-w-2xl text-xs leading-relaxed text-mist sm:text-[13px]">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Bar({ value, max = 100, color = "flame", className, height = "h-1.5" }: { value: number; max?: number; color?: "flame" | "plasma" | "toxic" | "danger" | "ice"; className?: string; height?: string }) {
  const colors = { flame: "from-ember to-flame", plasma: "from-[#2b9ec9] to-plasma", toxic: "from-[#2f9d6c] to-toxic", danger: "from-[#b52a3a] to-danger", ice: "from-[#7d93ac] to-ice" };
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className={cn("w-full overflow-hidden rounded-full bg-black/50 ring-1 ring-inset ring-white/10", height, className)}>
      <div className={cn("h-full rounded-full bg-gradient-to-r transition-[width] duration-200", colors[color])} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function StatBar({ label, value, icon }: { label: string; value: number; icon?: IconName }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-mist">
        <span className="flex items-center gap-1.5">{icon && <Icon name={icon} className="h-3 w-3 text-flame/80" />}{label}</span>
        <span className="font-display font-semibold text-ice">{value}<span className="text-mist/60">/10</span></span>
      </div>
      <div className="flex gap-1">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className={cn("h-1.5 flex-1 rounded-sm", i < value ? (i >= 7 ? "bg-flame" : "bg-ember/80") : "bg-white/10")} />
        ))}
      </div>
    </div>
  );
}

export function Stars({ count, size = 14, className }: { count: number; size?: number; className?: string }) {
  return (
    <div className={cn("flex items-center gap-0.5", className)}>
      {[0, 1, 2].map((i) => (
        <Icon key={i} name="star" size={size} className={i < count ? "text-ember drop-shadow-[0_0_5px_rgba(255,179,64,0.6)]" : "text-white/15"} strokeWidth={1.4} />
      ))}
      <span className="sr-only">{count} of 3 stars</span>
    </div>
  );
}

export function Currency({ coins, gems, compact, className }: { coins?: number; gems?: number; compact?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      {coins !== undefined && (
        <div className="flex items-center gap-1 rounded-md border border-ember/25 bg-black/40 px-2 py-1">
          <Icon name="coins" className="h-3.5 w-3.5 text-ember" />
          <span className="font-display text-[11px] font-semibold tracking-wide text-ice">{coins.toLocaleString()}</span>
        </div>
      )}
      {gems !== undefined && (
        <div className="flex items-center gap-1 rounded-md border border-plasma/25 bg-black/40 px-2 py-1">
          <Icon name="gems" className="h-3.5 w-3.5 text-plasma" />
          <span className="font-display text-[11px] font-semibold tracking-wide text-ice">{gems.toLocaleString()}</span>
        </div>
      )}
      {!compact && <span className="sr-only">currency</span>}
    </div>
  );
}

export function TopBar({ onBack, title, subtitle, right, backLabel }: { onBack?: () => void; title: string; subtitle?: string; right?: ReactNode; backLabel?: string }) {
  return (
    <div className="safe-top flex items-start justify-between gap-3 border-b border-white/[0.07] bg-ink/70 px-3 pb-3 pt-2 backdrop-blur-md sm:px-5">
      <div className="flex min-w-0 items-center gap-2">
        {onBack && (
          <button onClick={onBack} className="flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 font-display text-[10px] font-semibold uppercase tracking-[0.16em] text-mist transition hover:bg-white/10 hover:text-ice" aria-label={backLabel || "Back"}>
            <Icon name="back" className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{backLabel || "Back"}</span>
          </button>
        )}
        <div className="min-w-0">
          <div className="truncate font-display text-sm font-bold uppercase tracking-[0.12em] text-ice sm:text-base">{title}</div>
          {subtitle && <div className="truncate text-[10px] uppercase tracking-[0.16em] text-mist/80">{subtitle}</div>}
        </div>
      </div>
      {right && <div className="flex shrink-0 items-center gap-1.5">{right}</div>}
    </div>
  );
}

export function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-3 py-2 text-left">
      <span>
        <span className="block text-xs font-medium text-ice">{label}</span>
        {hint && <span className="mt-0.5 block text-[10px] leading-relaxed text-mist/80">{hint}</span>}
      </span>
      <span className={cn("relative h-6 w-11 shrink-0 rounded-full border transition-colors", on ? "border-flame/60 bg-flame/30" : "border-white/15 bg-white/10")}>
        <span className={cn("absolute top-0.5 h-4.5 w-4.5 rounded-full transition-all", on ? "left-[22px] bg-flame shadow-[0_0_8px_rgba(255,122,26,0.8)]" : "left-0.5 bg-mist")} style={{ height: 18, width: 18 }} />
      </span>
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string; icon?: IconName }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1 rounded-lg border border-white/10 bg-black/30 p-1">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={cn("flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 font-display text-[10px] font-semibold uppercase tracking-[0.12em] transition", value === o.id ? "bg-flame text-[#1a0d02]" : "text-mist hover:bg-white/5 hover:text-ice")}
        >
          {o.icon && <Icon name={o.icon} className="h-3.5 w-3.5" />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Slider({ value, min = 0, max = 100, step = 1, onChange, label, display }: { value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void; label: string; display?: string }) {
  return (
    <div className="py-1.5">
      <div className="mb-2 flex items-center justify-between text-[11px]">
        <span className="font-medium text-ice">{label}</span>
        <span className="font-display text-[11px] font-semibold text-flame">{display ?? value}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full" aria-label={label} />
    </div>
  );
}

export function Tag({ children, tone = "slate", className }: { children: ReactNode; tone?: "slate" | "flame" | "plasma" | "toxic" | "danger"; className?: string }) {
  const tones = {
    slate: "border-white/15 bg-white/[0.06] text-mist",
    flame: "border-flame/30 bg-flame/10 text-ember",
    plasma: "border-plasma/30 bg-plasma/10 text-plasma",
    toxic: "border-toxic/30 bg-toxic/10 text-toxic",
    danger: "border-danger/30 bg-danger/10 text-danger",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-display text-[9px] font-semibold uppercase tracking-[0.14em]", tones[tone], className)}>{children}</span>;
}

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <div className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-mist">{children}</div>
      {right}
    </div>
  );
}

export function EmptyState({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/5 text-mist"><Icon name={icon} className="h-6 w-6" /></div>
      <div className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-ice">{title}</div>
      <p className="max-w-xs text-xs leading-relaxed text-mist">{body}</p>
    </div>
  );
}
