import { useRef, useState } from "react";
import { Check, Eye, Film, Heart, Play, Plus, Tv } from "lucide-react";
import { EntityForm, type FieldDef } from "../../components/EntityForm";
import { Button, Chip, Empty, Input, Loading, Modal, Stars, cx } from "../../components/ui";
import { coverStyle } from "../../lib/covers";
import { fmtDate, todayIso } from "../../lib/format";
import { useCrud, useList } from "../../lib/hooks";
import { haptic, morphClose, morphOpen } from "../../lib/motion";
import { qs } from "../../api/client";

const STATUSES = [
  { id: "watching", label: "Watching", icon: Play },
  { id: "watchlist", label: "Watchlist", icon: Eye },
  { id: "watched", label: "Watched", icon: Check },
  { id: "dropped", label: "Dropped", icon: Tv },
] as const;

const fields: FieldDef[] = [
  { name: "title", label: "Title", required: true },
  { name: "kind", label: "Type", type: "select", options: ["movie", "series", "documentary", "anime"], required: true, half: true },
  { name: "status", label: "Status", type: "select", options: STATUSES.map((s) => ({ value: s.id, label: s.label })), required: true, half: true },
  { name: "year", label: "Year", type: "number", half: true, min: 1880, max: 2100 },
  { name: "watched_on", label: "Watched on", type: "date", half: true },
  { name: "genre", label: "Genre", half: true, placeholder: "Drama, Comedy" },
  { name: "language", label: "Language", half: true },
  { name: "platform", label: "Where", half: true, placeholder: "Netflix, Theatre…" },
  { name: "seasons_watched", label: "Seasons watched", type: "number", half: true, min: 0 },
  { name: "rating", label: "Your rating", type: "stars" },
  { name: "notes", label: "Thoughts", type: "textarea" },
  { name: "favorite", label: "One of my favourites", type: "checkbox" },
];

function Poster({ m, onOpen, onQuick }: { m: any; onOpen: (el: HTMLElement) => void; onQuick: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [justWatched, setJustWatched] = useState(false);
  return (
    <div ref={ref} className="group relative">
      <button onClick={() => onOpen(ref.current!)} className="interactive relative block aspect-[2/3] w-full overflow-hidden rounded-[18px] text-left shadow-[var(--shadow-1)]" style={coverStyle(m.title)}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_110%,rgb(0_0_0/.55),transparent_60%)]" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3 text-[10.5px] font-semibold tracking-wider uppercase opacity-85">
          <span>{m.kind === "series" ? "Series" : m.kind === "documentary" ? "Doc" : m.kind === "anime" ? "Anime" : "Film"}</span>
          {m.favorite && <Heart className="size-3.5 fill-current" />}
        </div>
        <div className="absolute inset-x-0 bottom-0 p-3.5">
          <div className="font-display line-clamp-3 text-[19px] leading-[1.1] font-medium">{m.title}</div>
          <div className="mt-1.5 text-[11px] opacity-80">{[m.year, m.platform].filter(Boolean).join(" · ")}</div>
        </div>
      </button>
      <div className="mt-2 flex min-h-7 items-center justify-between gap-2 px-0.5">
        {m.status === "watched" ? (
          <>
            <Stars size={13} value={m.rating} />
            <span className="text-[11px] text-ink-3">{fmtDate(m.watched_on)}</span>
          </>
        ) : m.status === "watchlist" || m.status === "watching" ? (
          <button
            onClick={() => { setJustWatched(true); haptic(12); onQuick(); }}
            className={cx("press flex h-7 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium", justWatched ? "bg-good/15 text-good" : "bg-hue/12 text-hue hover:bg-hue/20")}
          >
            <Check className={cx("size-3.5 transition-transform duration-300", justWatched && "scale-125")} />
            {justWatched ? "Watched" : "Mark watched"}
          </button>
        ) : (
          <span className="text-[11px] text-ink-3">Dropped</span>
        )}
      </div>
    </div>
  );
}

export default function Movies() {
  const [status, setStatus] = useState<string>("");
  const [q, setQ] = useState("");
  const list = useList("/movies", qs({ status, q, limit: 500 }));
  const crud = useCrud("/movies", ["/leisure/summary"]);
  const [edit, setEdit] = useState<any | null>(null);
  const [rateFor, setRateFor] = useState<any | null>(null);
  const from = useRef<HTMLElement | null>(null);

  const open = (m: any, el: HTMLElement) => {
    from.current = el;
    morphOpen(el, () => setEdit(m));
  };
  const close = () => (edit?.id ? morphClose(from.current, () => setEdit(null)) : setEdit(null));
  const items = list.data || [];
  const watching = !status ? items.filter((m: any) => m.status === "watching") : [];
  const rest = !status ? items.filter((m: any) => m.status !== "watching") : items;

  const markWatched = async (m: any) => {
    const saved = await crud.update.mutateAsync({ id: m.id, data: { status: "watched", watched_on: todayIso() } });
    setTimeout(() => setRateFor(saved), 350);
  };

  const grid = (ms: any[]) => (
    <div className="stagger grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5">
      {ms.map((m: any) => <Poster key={m.id} m={m} onOpen={(el) => open(m, el)} onQuick={() => markWatched(m)} />)}
    </div>
  );

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="no-scrollbar -mx-1 flex flex-1 gap-1.5 overflow-x-auto px-1 py-0.5">
          <Chip active={!status} onClick={() => setStatus("")}>All</Chip>
          {STATUSES.map((s) => (
            <Chip key={s.id} active={status === s.id} onClick={() => setStatus(status === s.id ? "" : s.id)}><s.icon className="size-3.5" />{s.label}</Chip>
          ))}
        </div>
        <Input placeholder="Search titles, genres…" value={q} onChange={(e) => setQ(e.target.value)} className="sm:max-w-[240px]" />
        <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setEdit({ kind: "movie", status: "watchlist" })}>Title</Button>
      </div>

      {list.isLoading ? (
        <Loading variant="grid" />
      ) : items.length === 0 ? (
        <Empty icon={<Film className="size-5" />} title={q || status ? "Nothing here" : "Start your watchlist"} hint="Save films and shows you want to see, then rate them when you're done." action={<Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setEdit({ kind: "movie", status: "watchlist" })}>Add a title</Button>} />
      ) : (
        <div className="space-y-8">
          {watching.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-ink-2"><Play className="size-3.5 text-hue" />Continue watching</h2>
              {grid(watching)}
            </section>
          )}
          <section>
            {watching.length > 0 && <h2 className="mb-3 text-[13px] font-semibold text-ink-2">Everything else</h2>}
            {grid(rest)}
          </section>
        </div>
      )}

      <Modal open={!!edit} onClose={close} title={edit?.id ? edit.title : "Add a movie or show"} wide morph={!!edit?.id}>
        {edit && (
          <EntityForm
            key={edit.id || "new"}
            fields={fields}
            initial={edit}
            onSubmit={async (data) => {
              if (data.status === "watched" && !data.watched_on) data.watched_on = todayIso();
              edit.id ? await crud.update.mutateAsync({ id: edit.id, data }) : await crud.create.mutateAsync(data);
              haptic(10);
              close();
            }}
            onDelete={edit.id ? async () => { await crud.remove.mutateAsync(edit.id); setEdit(null); } : undefined}
          />
        )}
      </Modal>

      <Modal open={!!rateFor} onClose={() => setRateFor(null)} title="How was it?">
        {rateFor && (
          <div className="text-center">
            <div className="mx-auto mb-4 grid aspect-[2/3] w-28 place-items-end overflow-hidden rounded-2xl p-3 text-left" style={coverStyle(rateFor.title)}>
              <div className="font-display text-sm leading-tight font-medium">{rateFor.title}</div>
            </div>
            <Stars size={34} value={rateFor.rating} onChange={async (v) => { await crud.update.mutateAsync({ id: rateFor.id, data: { rating: v } }); setTimeout(() => setRateFor(null), 250); }} className="justify-center" />
            <p className="mt-3 text-xs text-ink-3">Tap a star, or close to skip.</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
