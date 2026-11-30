import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Bar, BarChart, Cell, XAxis } from "recharts";
import { AlertCircle, ArrowUpRight, BookOpen, Check, Compass, Droplets, Dumbbell, Film, Flame, Footprints, GraduationCap, Plus, Target, Timer, Wallet } from "lucide-react";
import { get, post, put, qs } from "../api/client";
import { InsightCard } from "../components/AI";
import { ChartBox, axis, tip } from "../components/charts";
import { FocusView } from "../components/Focus";
import { Photo } from "../components/Photo";
import { Badge, Button, Card, CompleteCheck, Empty, Loading, Progress, Ring, Stat, Ticker, cx } from "../components/ui";
import { fmtDate, fmtTime, greeting, money, moneyShort, num, pct, relDay, todayIso } from "../lib/format";
import { useInvalidate } from "../lib/hooks";
import { haptic, morphClose, morphOpen } from "../lib/motion";

const PRIORITY_TONE: Record<string, string> = { urgent: "bad", high: "warn", medium: "accent", low: "neutral" };

/** One task line. `onOpen` gets the row element so callers can morph it into a sheet. */
export function TaskRow({ t, onDone, onOpen }: { t: any; onDone: (id: string) => void; onOpen?: (t: any, el: HTMLElement) => void }) {
  const overdue = t.due_date && t.due_date < todayIso() && t.status !== "done";
  const done = t.status === "done";
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      className={cx("flex items-center gap-3 rounded-xl py-2.5", onOpen && "-mx-2 cursor-pointer px-2 transition-colors duration-200 hover:bg-surface-2/70")}
      onClick={onOpen ? () => onOpen(t, ref.current!) : undefined}
    >
      <CompleteCheck done={done} onToggle={() => onDone(t.id)} label={`${done ? "Reopen" : "Complete"} ${t.title}`} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[14.5px]">
          <span className="strike" data-on={done}>{t.title}</span>
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-ink-3">
          <span className="capitalize">{t.category.replace("_", " ")}</span>
          {t.scheduled_start && <span>· {fmtTime(t.scheduled_start)}</span>}
          {t.estimate_minutes && <span>· {t.estimate_minutes}m</span>}
          {t.due_date && <span className={cx(overdue && "font-medium text-bad")}>· {relDay(t.due_date)}</span>}
        </div>
      </div>
      {t.priority !== "low" && !done && <Badge tone={PRIORITY_TONE[t.priority]}>{t.priority}</Badge>}
    </div>
  );
}

function ExploreTile() {
  const s = useQuery({ queryKey: ["/leisure/summary"], queryFn: () => get("/leisure/summary") });
  const last = useQuery<any[]>({ queryKey: ["/experiences", qs({ limit: 1 })], queryFn: () => get(`/experiences${qs({ limit: 1 })}`) });
  const watching = useQuery<any[]>({ queryKey: ["/movies", qs({ status: "watching", limit: 1 })], queryFn: () => get(`/movies${qs({ status: "watching", limit: 1 })}`) });
  const e = last.data?.[0];
  const book = s.data?.books.reading?.[0];
  if (s.isLoading) return <div className="skeleton col-span-2 h-[232px] rounded-[22px]" />;
  return (
    <div className="col-span-2 grid grid-cols-2 gap-3 sm:gap-4">
      <Link to={`/experiences${e ? `?open=${e.id}` : ""}`} viewTransition className="tile hue-travel interactive relative block min-h-[200px] overflow-hidden p-0">
        {e?.cover_id ? <Photo id={e.cover_id} className="absolute inset-0" /> : <div className="postcard absolute inset-0" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase opacity-90">
            <Compass className="size-3.5" /> Latest moment
          </div>
          <div className="font-display mt-1 text-lg leading-tight font-medium">{e ? e.title : "Capture a moment"}</div>
          {e && <div className="mt-0.5 text-xs opacity-80">{[e.place, fmtDate(e.happened_on)].filter(Boolean).join(" · ")}</div>}
        </div>
      </Link>
      <div className="grid gap-3 sm:gap-4">
        <Link to="/experiences?tab=books" viewTransition className="tile hue-books interactive block p-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-ink-2">
            <span className="grid size-6 place-items-center rounded-lg bg-hue/15 text-hue"><BookOpen className="size-3.5" /></span>
            Reading
          </div>
          {book ? (
            <>
              <div className="mt-2 line-clamp-1 text-sm font-medium">{book.title}</div>
              <Progress className="mt-2" hue="books" value={book.pages_total ? book.pages_read / book.pages_total : 0} />
              <div className="mt-1 text-[11px] text-ink-3 tabular-nums">{book.pages_read}{book.pages_total ? ` / ${book.pages_total}` : ""} pages</div>
            </>
          ) : (
            <div className="mt-2 text-sm text-ink-3">{s.data?.books.finished_this_year ?? 0} finished this year</div>
          )}
        </Link>
        <Link to="/experiences?tab=movies" viewTransition className="tile hue-movies interactive block p-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-ink-2">
            <span className="grid size-6 place-items-center rounded-lg bg-hue/15 text-hue"><Film className="size-3.5" /></span>
            Watching
          </div>
          <div className="mt-2 line-clamp-1 text-sm font-medium">{watching.data?.[0]?.title ?? "Nothing on"}</div>
          <div className="mt-0.5 text-[11px] text-ink-3">{s.data?.movies.watched_this_year ?? 0} watched in {s.data?.year}</div>
        </Link>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data: d, isLoading } = useQuery({ queryKey: ["dashboard"], queryFn: () => get("/dashboard") });
  const inv = useInvalidate();
  const [focus, setFocus] = useState<any | null>(null);
  const focusFrom = useRef<HTMLElement | null>(null);
  if (isLoading || !d) return <Loading />;

  const complete = async (id: string) => {
    await post(`/tasks/${id}/complete`);
    inv("/tasks");
  };
  const toggleHabit = async (id: string) => {
    haptic(10);
    await post(`/habits/${id}/toggle`);
    inv("/habits/status");
  };
  const addWater = async () => {
    haptic(8);
    await put(`/fitness/activity/${d.date}`, { add_water_ml: 250 });
    inv("/fitness/summary");
  };
  const openFocus = (t: any, el: HTMLElement) => {
    focusFrom.current = el;
    morphOpen(el, () => setFocus(t));
  };
  const closeFocus = () => morphClose(focusFrom.current, () => setFocus(null));

  const hour = new Date().getHours();
  const todayTasks = [...d.tasks.overdue, ...d.tasks.due_today];
  const next = todayTasks[0] ?? d.tasks.upcoming[0];
  const f = d.fitness;
  const score = d.productivity.score;
  const left = todayTasks.length;
  const summary = [
    left ? `${left} task${left > 1 ? "s" : ""} to go` : d.tasks.done_today.length ? "Everything for today is done" : "A clear day",
    d.tasks.overdue.length ? `${d.tasks.overdue.length} overdue` : null,
    `${money(d.finance.today_expense)} spent`,
  ].filter(Boolean);

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {/* ---------------------------------------------- hero */}
        <section className="card relative col-span-2 overflow-hidden p-5 sm:p-6 lg:row-span-2">
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-accent/15 blur-3xl" />
          <div className="relative">
            <div className="text-[12px] font-semibold tracking-wider text-accent uppercase">{fmtDate(d.date, { weekday: "long", day: "numeric", month: "long" })}</div>
            <h1 className="font-display mt-2 text-[32px] leading-[1.05] font-medium sm:text-[40px]">
              {greeting()}
              {d.greeting_name ? <>,<br className="sm:hidden" /> {d.greeting_name}</> : ""}
            </h1>
            <p className="mt-2 text-[15px] text-ink-2">{summary.join(" · ")}</p>

            <div className="mt-6 flex items-center gap-5">
              <Ring value={score / 100} size={112} stroke={9}>
                <div>
                  <div className="text-[28px] leading-none font-semibold tabular-nums"><Ticker>{score}</Ticker></div>
                  <div className="mt-1 text-[10px] font-medium tracking-wide text-ink-3 uppercase">Day score</div>
                </div>
              </Ring>
              <div className="flex-1 space-y-2.5">
                {Object.entries(d.productivity.components).slice(0, 4).map(([k, v]: any) => (
                  <div key={k}>
                    <div className="mb-1 flex justify-between text-xs"><span className="text-ink-2 capitalize">{k}</span><span className="text-ink-3 tabular-nums">{v}%</span></div>
                    <Progress value={v / 100} />
                  </div>
                ))}
              </div>
            </div>

            {next && (
              <FocusLauncher t={next} onOpen={openFocus} />
            )}
            <div className="mt-6 hidden lg:block">
              <div className="text-[11px] font-semibold tracking-wider text-ink-3 uppercase">Your week</div>
              <ChartBox height={120}>
                <BarChart data={d.productivity_week} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                  <XAxis dataKey="date" {...axis} tickFormatter={(s) => new Date(s).toLocaleDateString("en-IN", { weekday: "short" })} />
                  {tip}
                  <Bar dataKey="score" radius={[6, 6, 6, 6]}>
                    {d.productivity_week.map((x: any) => <Cell key={x.date} fill={x.date === d.date ? "var(--accent)" : "color-mix(in oklab, var(--accent) 22%, transparent)"} />)}
                  </Bar>
                </BarChart>
              </ChartBox>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------- today's tasks */}
        <Card
          hue="plan"
          className="col-span-2 lg:row-span-2"
          icon={<Check className="size-3.5" strokeWidth={2.6} />}
          title={`Today · ${d.tasks.done_today.length} done`}
          action={<Link to="/tasks" viewTransition className="press flex items-center gap-0.5 text-xs font-medium text-hue">Planner <ArrowUpRight className="size-3.5" /></Link>}
        >
          {d.tasks.overdue.length > 0 && (
            <div className="mb-2 flex items-center gap-1.5 rounded-xl bg-bad/10 px-3 py-2 text-xs font-medium text-bad">
              <AlertCircle className="size-3.5" /> {d.tasks.overdue.length} overdue, start with these
            </div>
          )}
          {todayTasks.length === 0 && d.tasks.done_today.length === 0 ? (
            <Empty icon={<Check className="size-5" />} title="Nothing due today" hint="Add tasks in the planner or let Aaroh suggest some." />
          ) : (
            <div className="divide-y divide-line/70">
              {[...todayTasks, ...d.tasks.done_today].slice(0, 7).map((t: any) => <TaskRow key={t.id} t={t} onDone={complete} onOpen={openFocus} />)}
            </div>
          )}
          {d.tasks.upcoming.length > 0 && (
            <>
              <div className="mt-4 mb-1 text-[11px] font-semibold tracking-wider text-ink-3 uppercase">Coming up</div>
              <div className="divide-y divide-line/70">{d.tasks.upcoming.slice(0, 3).map((t: any) => <TaskRow key={t.id} t={t} onDone={complete} onOpen={openFocus} />)}</div>
            </>
          )}
        </Card>

        {/* ---------------------------------------------- quick stats */}
        <Stat hue="money" icon={<Wallet className="size-3.5" />} label="Spent today" value={money(d.finance.today_expense)} sub={<>{d.finance.budget ? <><Progress hue="money" className="mt-2 mb-1" value={d.finance.budget_used_pct} />{pct(d.finance.budget_used_pct)} of {moneyShort(d.finance.budget)} budget</> : `${money(d.finance.month_expense)} this month`}{d.investments && <Link to="/investments" viewTransition className="mt-1 block font-medium text-hue">Net worth {moneyShort(d.investments.net_worth)}</Link>}</>} />
        <Stat hue="fitness" icon={<Flame className="size-3.5" />} label="Protein" value={`${num(f.protein_g)} g`} sub={<><Progress hue="fitness" className="mt-2 mb-1" value={f.protein_g / f.protein_target} />of {num(f.protein_target)} g</>} />
        <Stat hue="learn" icon={<GraduationCap className="size-3.5" />} label="Learning" value={`${d.learning.today_minutes} min`} sub={<><Progress hue="learn" className="mt-2 mb-1" value={d.learning.week_minutes / Math.max(1, d.learning.week_target_minutes)} />{Math.round((d.learning.week_minutes / 60) * 10) / 10} / {d.learning.week_target_minutes / 60} h this week</>} />
        <Stat hue="fitness" icon={<Footprints className="size-3.5" />} label="Steps" value={num(f.steps)} sub={<><Progress hue="fitness" className="mt-2 mb-1" value={f.steps / f.steps_target} />of {num(f.steps_target)}</>} />
      </div>

      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {/* ---------------------------------------------- water */}
        <div className="tile hue-travel flex flex-col p-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-ink-2">
            <span className="grid size-6 place-items-center rounded-lg bg-hue/15 text-hue"><Droplets className="size-3.5" /></span>
            Water
          </div>
          <div className="mt-2.5 text-[22px] leading-none font-semibold tabular-nums"><Ticker>{(f.water_ml / 1000).toFixed(2)}</Ticker><span className="ml-0.5 text-sm font-medium text-ink-3">L</span></div>
          <Progress hue="travel" className="mt-3" value={f.water_ml / f.water_target} />
          <Button size="sm" variant="secondary" className="mt-3 rounded-full" onClick={addWater} icon={<Plus className="size-3.5" />}>250 ml</Button>
        </div>

        {/* ---------------------------------------------- workout */}
        <Link to="/fitness" viewTransition className="tile hue-fitness interactive flex flex-col p-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-ink-2">
            <span className="grid size-6 place-items-center rounded-lg bg-hue/15 text-hue"><Dumbbell className="size-3.5" /></span>
            Workout
          </div>
          <div className="mt-2.5 flex-1 text-sm font-medium">{f.workouts.length ? f.workouts.map((w: any) => w.title).join(", ") : "Rest / not logged"}</div>
          <div className="mt-2 flex gap-1" aria-label={`Gym ${d.fitness_week.gym_sessions} of ${d.fitness_week.gym_target} this week`}>
            {Array.from({ length: Math.max(d.fitness_week.gym_target, 1) }).map((_, i) => <span key={i} className={cx("h-1.5 flex-1 rounded-full", i < d.fitness_week.gym_sessions ? "bg-hue" : "bg-ink/8")} />)}
          </div>
          <div className="mt-1.5 text-[11px] text-ink-3">{d.fitness_week.gym_sessions}/{d.fitness_week.gym_target} sessions this week</div>
        </Link>

        {/* ---------------------------------------------- AI */}
        <InsightCard className="col-span-2 lg:row-span-2" kind={hour >= 17 ? "evening_review" : "morning_briefing"} title={hour >= 17 ? "Evening review" : "Morning briefing"} cta={hour >= 17 ? "Review my day" : "Brief me"} />

        {/* ---------------------------------------------- habits */}
        <Card hue="journal" className="col-span-2" icon={<Flame className="size-3.5" />} title="Habits">
          {d.habits.length === 0 ? (
            <Empty title="No habits yet" action={<Link className="text-sm text-accent" to="/tasks?tab=habits">Add a habit</Link>} />
          ) : (
            <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
              {d.habits.map((h: any) => (
                <div key={h.id} className="flex items-center gap-3">
                  <CompleteCheck size={26} done={h.done_today} onToggle={() => toggleHabit(h.id)} label={`Toggle ${h.name}`} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm">{h.name}</div>
                    <div className="mt-1 flex gap-0.5">{h.last_7.map((x: boolean, i: number) => <span key={i} className={cx("h-1.5 w-3 rounded-full transition-colors duration-300", x ? "bg-hue" : "bg-ink/8")} />)}</div>
                  </div>
                  <span className="text-xs text-ink-3 tabular-nums">{h.streak}d</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <ExploreTile />

        <Card className="col-span-2 sm:col-span-1" icon={<Target className="size-3.5" />} title="Goals" action={<Link to="/tasks?tab=goals" viewTransition className="text-xs font-medium text-accent">All</Link>}>
          {d.goals.length === 0 ? <Empty title="No active goals" /> : (
            <div className="space-y-3.5">
              {d.goals.slice(0, 4).map((g: any) => (
                <div key={g.id}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-sm"><span className="truncate">{g.title}</span><span className="text-xs text-ink-3 tabular-nums">{g.progress !== null ? pct(g.progress) : `${g.milestones_done}/${g.milestones_total}`}</span></div>
                  <Progress value={g.progress ?? (g.milestones_total ? g.milestones_done / g.milestones_total : 0)} />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="col-span-2 sm:col-span-1" hue="work" icon={<BookOpen className="size-3.5" />} title="Work today" action={<Link to="/work" viewTransition className="text-xs font-medium text-hue">Log</Link>}>
          {d.work_today.length === 0 ? <p className="text-sm text-ink-3">Two lines at the end of the day become your weekly report.</p> : (
            <div className="space-y-2">{d.work_today.map((w: any, i: number) => <div key={i} className="text-sm"><Badge tone="hue">{w.project || "General"}</Badge><p className="mt-1 line-clamp-3 text-ink-2">{w.summary}</p></div>)}</div>
          )}
        </Card>
      </div>

      <FocusView task={focus} onClose={closeFocus} onComplete={complete} />
    </div>
  );
}

function FocusLauncher({ t, onOpen }: { t: any; onOpen: (t: any, el: HTMLElement) => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <button ref={ref} onClick={() => onOpen(t, ref.current!)} className="tile hue-plan interactive mt-6 flex w-full items-center gap-3 p-3.5 text-left">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-hue text-white dark:text-bg">
        <Timer className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold tracking-wider text-hue uppercase">Next up · focus</span>
        <span className="block truncate text-[15px] font-medium">{t.title}</span>
      </span>
      <ArrowUpRight className="size-4 text-ink-3" />
    </button>
  );
}
