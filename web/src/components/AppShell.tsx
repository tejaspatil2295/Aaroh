import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  BookOpen,
  Briefcase,
  CheckSquare,
  Compass,
  Dumbbell,
  GraduationCap,
  LayoutGrid,
  Lightbulb,
  LineChart,
  Moon,
  MoreHorizontal,
  Settings,
  Sparkles,
  Sun,
  Wallet,
  X,
} from "lucide-react";
import { cx, type Hue } from "./ui";
import { useAuth } from "../auth/AuthContext";
import { useReminderSync } from "../lib/useReminderSync";
import { applyTheme, isDark } from "../lib/theme";
import { useReducedMotion, withTransition } from "../lib/motion";

type NavItem = { to: string; label: string; short?: string; icon: typeof Wallet; hue: Hue; group: "core" | "life" | "system" };
export const NAV: NavItem[] = [
  { to: "/", label: "Today", icon: LayoutGrid, hue: "accent", group: "core" },
  { to: "/tasks", label: "Plan", icon: CheckSquare, hue: "plan", group: "core" },
  { to: "/companion", label: "Aaroh AI", short: "AI", icon: Sparkles, hue: "ai", group: "core" },
  { to: "/finance", label: "Money", icon: Wallet, hue: "money", group: "core" },
  { to: "/investments", label: "Investments", icon: LineChart, hue: "invest", group: "core" },
  { to: "/fitness", label: "Fitness", icon: Dumbbell, hue: "fitness", group: "life" },
  { to: "/learning", label: "Learning", icon: GraduationCap, hue: "learn", group: "life" },
  { to: "/experiences", label: "Travel, movies & books", short: "Explore", icon: Compass, hue: "travel", group: "life" },
  { to: "/journal", label: "Journal", icon: BookOpen, hue: "journal", group: "life" },
  { to: "/work", label: "Work", icon: Briefcase, hue: "work", group: "life" },
  { to: "/side-income", label: "Side income", icon: Lightbulb, hue: "money", group: "life" },
  { to: "/settings", label: "Settings", icon: Settings, hue: "work", group: "system" },
];
// With view transitions the router cross-fades pages itself; otherwise pages rise in with CSS.
const HAS_VT = typeof document !== "undefined" && "startViewTransition" in document;
const DOCK = ["/", "/tasks", "/experiences", "/finance", "/companion"];

function isActive(path: string, to: string) {
  return to === "/" ? path === "/" : path === to || path.startsWith(to + "/");
}

function ThemeButton({ className }: { className?: string }) {
  const [dark, setDark] = useState(isDark());
  return (
    <button
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={() =>
        withTransition(() => {
          applyTheme(dark ? "light" : "dark");
          setDark(!dark);
        })
      }
      className={cx("press grid size-9 place-items-center rounded-xl text-ink-2 hover:bg-surface-2 hover:text-ink", className)}
    >
      {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </button>
  );
}

export function AppShell() {
  const { user } = useAuth();
  const [more, setMore] = useState(false);
  const loc = useLocation();
  const reduced = useReducedMotion();
  useEffect(() => setMore(false), [loc.pathname]);
  useReminderSync();

  // Dock indicator: equal-width slots, so the pill only ever translates.
  const dockIdx = DOCK.findIndex((to) => isActive(loc.pathname, to));
  const sideRef = useRef<HTMLElement>(null);
  const [sidePill, setSidePill] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = sideRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
    setSidePill(el ? el.offsetTop : null);
  }, [loc.pathname]);

  const groups: [string, NavItem[]][] = [
    ["", NAV.filter((n) => n.group === "core")],
    ["Life", NAV.filter((n) => n.group === "life")],
  ];

  return (
    <div className="relative flex min-h-full">
      <div className="aurora" aria-hidden />

      {/* ------------------------------------------------ desktop sidebar */}
      <aside className="vt-side sticky top-0 z-10 hidden h-screen w-[248px] shrink-0 flex-col px-3 py-5 lg:flex">
        <div className="mb-7 flex items-center gap-2.5 px-2.5">
          <img src="/icon.svg" alt="" className="size-8" />
          <div>
            <div className="font-display text-[19px] leading-none font-semibold tracking-tight">Aaroh</div>
            <div className="mt-1 text-[11px] text-ink-3">Your life, rising gently</div>
          </div>
        </div>
        <nav ref={sideRef} className="relative flex flex-1 flex-col gap-0.5 overflow-y-auto no-scrollbar" aria-label="Sections">
          {sidePill !== null && <span aria-hidden className="nav-pill absolute inset-x-0 top-0 h-10 rounded-xl border border-line bg-surface shadow-[var(--shadow-1)]" style={{ transform: `translateY(${sidePill}px)` }} />}
          {groups.map(([name, items]) => (
            <div key={name || "core"} className="contents">
              {name && <div className="mt-4 mb-1 px-3 text-[11px] font-semibold tracking-wider text-ink-3 uppercase">{name}</div>}
              {items.map(({ to, label, icon: Icon, hue }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/"}
                  viewTransition={!reduced}
                  className={({ isActive }) => cx(`hue-${hue} press relative z-10 flex h-10 items-center gap-3 rounded-xl px-3 text-sm`, isActive ? "font-medium text-ink" : "text-ink-2 hover:text-ink")}
                >
                  {({ isActive }) => (
                    <>
                      <span className={cx("grid size-6 place-items-center rounded-lg transition-colors duration-200", isActive ? "bg-hue text-white dark:text-bg" : "text-ink-3")}>
                        <Icon className="size-[15px]" strokeWidth={isActive ? 2.2 : 1.8} />
                      </span>
                      {label}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="mt-3 flex items-center gap-1 border-t border-line px-1 pt-3">
          <NavLink to="/settings" viewTransition={!reduced} className="press flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-surface-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-[13px] font-semibold text-accent">{(user?.full_name || user?.email || "?").slice(0, 1).toUpperCase()}</span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-medium">{user?.full_name || "You"}</span>
              <span className="block truncate text-[11px] text-ink-3">{user?.email}</span>
            </span>
          </NavLink>
          <ThemeButton />
        </div>
      </aside>

      {/* ------------------------------------------------ content */}
      <main className="relative min-w-0 flex-1 pb-32 lg:pb-12 safe-top">
        <div className="mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6 lg:px-8 lg:pt-9">
          <div className="mb-1 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2">
              <img src="/icon.svg" alt="" className="size-7" />
              <span className="font-display text-[17px] font-semibold">Aaroh</span>
            </div>
            <ThemeButton />
          </div>
          <div key={loc.pathname} className={reduced || HAS_VT ? "" : "page-enter"}>
            <Outlet />
          </div>
        </div>
      </main>

      {/* ------------------------------------------------ mobile dock */}
      <nav className="vt-dock fixed inset-x-3 bottom-3 z-40 lg:hidden safe-bottom" aria-label="Primary">
        <div className="dock relative grid grid-cols-6 rounded-[26px] border border-line p-1.5 shadow-[var(--shadow-2)]">
          {dockIdx >= 0 && (
            <span aria-hidden className="nav-pill absolute top-1.5 bottom-1.5 left-1.5 rounded-[20px] bg-accent-soft" style={{ width: "calc((100% - 12px) / 6)", transform: `translateX(${dockIdx * 100}%)` }} />
          )}
          {DOCK.map((to) => NAV.find((n) => n.to === to)!).map(({ to, label, short, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"} viewTransition={!reduced} className={({ isActive }) => cx("press relative z-10 flex flex-col items-center gap-0.5 rounded-[20px] py-1.5 text-[10.5px] font-medium", isActive ? "text-accent" : "text-ink-3")}>
              {({ isActive }) => (
                <>
                  <Icon className={cx("size-[21px] transition-transform duration-300", isActive && "-translate-y-px scale-105")} strokeWidth={isActive ? 2.2 : 1.8} />
                  <span className="max-w-full truncate px-0.5">{short || label}</span>
                </>
              )}
            </NavLink>
          ))}
          <button onClick={() => setMore(true)} className="press relative z-10 flex flex-col items-center gap-0.5 py-1.5 text-[10.5px] font-medium text-ink-3" aria-haspopup="dialog">
            <MoreHorizontal className="size-[21px]" />
            More
          </button>
        </div>
      </nav>

      {more && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="All sections">
          <div className="backdrop-in absolute inset-0 bg-[var(--scrim)] backdrop-blur-[3px]" onClick={() => setMore(false)} />
          <div className="sheet-in absolute inset-x-0 bottom-0 rounded-t-[28px] border-t border-line bg-surface p-5 pb-6 safe-bottom">
            <div className="grabber" />
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-xl font-medium">Everything</span>
              <button onClick={() => setMore(false)} aria-label="Close" className="press grid size-9 place-items-center rounded-full bg-surface-2 text-ink-2">
                <X className="size-[18px]" />
              </button>
            </div>
            <div className="stagger grid grid-cols-3 gap-2.5">
              {NAV.map(({ to, label, short, icon: Icon, hue }) => (
                <NavLink key={to} to={to} end={to === "/"} viewTransition={!reduced} className={({ isActive }) => cx(`tile hue-${hue} press flex flex-col items-start gap-3 p-3 text-[12.5px] font-medium`, isActive ? "text-ink ring-2 ring-hue/40" : "text-ink-2")}>
                  <span className="grid size-8 place-items-center rounded-xl bg-hue text-white dark:text-bg">
                    <Icon className="size-4" strokeWidth={2} />
                  </span>
                  <span className="leading-tight">{to === "/experiences" ? short : label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
