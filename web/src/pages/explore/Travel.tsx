import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Camera, Heart, ImagePlus, MapPin, Pencil, Plus, Star, Trash2, Users, Wallet, X } from "lucide-react";
import { api, del, get, patch, qs } from "../../api/client";
import { EntityForm, type FieldDef } from "../../components/EntityForm";
import { Photo, compressImage } from "../../components/Photo";
import { Badge, Button, Chip, Empty, ErrorNote, Input, Loading, Modal, Stars, cx } from "../../components/ui";
import { fmtDate, money, todayIso } from "../../lib/format";
import { useCrud, useList } from "../../lib/hooks";
import { haptic, morphClose, morphOpen } from "../../lib/motion";

const KINDS = [
  { id: "trip", label: "Trips", emoji: "🧳" },
  { id: "daily", label: "Everyday", emoji: "☀️" },
  { id: "food", label: "Food", emoji: "🍜" },
  { id: "outing", label: "Outings", emoji: "🎟️" },
  { id: "nature", label: "Nature", emoji: "🌿" },
  { id: "event", label: "Events", emoji: "🎶" },
  { id: "other", label: "Other", emoji: "✨" },
];
const KIND = Object.fromEntries(KINDS.map((k) => [k.id, k]));

const fields: FieldDef[] = [
  { name: "title", label: "What was it?", required: true, placeholder: "Sunrise at Sinhagad" },
  { name: "kind", label: "Type", type: "select", options: KINDS.map((k) => ({ value: k.id, label: `${k.emoji} ${k.label.replace(/s$/, "")}` })), required: true, half: true },
  { name: "happened_on", label: "Date", type: "date", required: true, half: true },
  { name: "place", label: "Place", half: true, placeholder: "Lonavala" },
  { name: "end_date", label: "Until (for trips)", type: "date", half: true },
  { name: "rating", label: "How was it?", type: "stars", half: true },
  { name: "spent", label: "Spent (₹)", type: "number", half: true, min: 0 },
  { name: "companions", label: "With", half: true, placeholder: "Friends, family…" },
  { name: "country", label: "Country", half: true },
  { name: "story", label: "The story", type: "textarea", placeholder: "What made it worth remembering?" },
  { name: "tags", label: "Tags", type: "tags" },
  { name: "favorite", label: "Add to favourites", type: "checkbox" },
];

type Att = { id: string; entity_id: string; filename: string; created_at: string };

/** Upload photos one after another (compressed first), reporting progress per file. */
async function uploadPhotos(expId: string, files: File[], onEach?: (i: number) => void): Promise<Att[]> {
  const out: Att[] = [];
  for (let i = 0; i < files.length; i++) {
    onEach?.(i);
    const small = await compressImage(files[i]);
    const fd = new FormData();
    fd.append("file", small, small.name);
    out.push(await api<Att>(`/attachments${qs({ entity_type: "experience", entity_id: expId })}`, { method: "POST", body: fd }));
  }
  return out;
}

/* ------------------------------------------------------------------ photo picker */

/** Two big targets on a phone: take a photo now, or pick several from the gallery. */
function PickButtons({ onFiles, compact }: { onFiles: (f: File[]) => void; compact?: boolean }) {
  const take = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length) onFiles(files);
  };
  const cls = cx("press flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-hue/40 bg-hue/6 font-medium text-hue hover:bg-hue/10", compact ? "h-11 text-[13px]" : "h-14 text-sm");
  return (
    <div className="flex gap-2">
      <label className={cls}>
        <Camera className="size-[18px]" /> Camera
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={take} />
      </label>
      <label className={cls}>
        <ImagePlus className="size-[18px]" /> Gallery
        <input type="file" accept="image/*" multiple className="sr-only" onChange={take} />
      </label>
    </div>
  );
}

function PendingPhotos({ files, setFiles, busyIndex }: { files: File[]; setFiles: (f: File[]) => void; busyIndex: number | null }) {
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  return (
    <div className="space-y-3">
      <PickButtons onFiles={(f) => setFiles([...files, ...f])} />
      {files.length > 0 && (
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {urls.map((u, i) => (
            <div key={u} className={cx("fade-in relative size-20 shrink-0 overflow-hidden rounded-2xl", busyIndex !== null && i >= busyIndex && "skeleton")}>
              <img src={u} alt="" className={cx("size-full object-cover transition-opacity duration-300", busyIndex !== null && i >= busyIndex && "opacity-50")} />
              {busyIndex === null && (
                <button type="button" aria-label="Remove photo" onClick={() => setFiles(files.filter((_, j) => j !== i))} className="press absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-black/55 text-white">
                  <X className="size-3.5" />
                </button>
              )}
              {i === 0 && <span className="absolute bottom-1 left-1 rounded-full bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white">Cover</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ card */

function ExperienceCard({ e, photos, big, onOpen }: { e: any; photos: Att[]; big?: boolean; onOpen: (el: HTMLElement) => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const cover = e.cover_id || photos[0]?.id;
  return (
    <button
      ref={ref}
      onClick={() => onOpen(ref.current!)}
      className={cx("tile hue-travel interactive group relative block overflow-hidden p-0 text-left", big ? "col-span-2 row-span-2 min-h-[300px] sm:min-h-[380px]" : "min-h-[200px] sm:min-h-[220px]")}
    >
      {cover ? <Photo id={cover} alt={e.title} className="absolute inset-0 transition-transform duration-500 group-hover:scale-[1.03]" /> : <div className="postcard absolute inset-0" />}
      {!cover && <div className="absolute top-4 left-4 text-4xl opacity-90">{KIND[e.kind]?.emoji}</div>}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
      <div className="absolute top-3 right-3 flex gap-1.5">
        {e.favorite && <span className="grid size-7 place-items-center rounded-full bg-black/35 text-white backdrop-blur"><Heart className="size-3.5 fill-current" /></span>}
        {photos.length > 1 && <span className="rounded-full bg-black/35 px-2 py-1 text-[11px] font-medium text-white backdrop-blur">{photos.length} photos</span>}
      </div>
      <div className={cx("absolute inset-x-0 bottom-0 text-white", big ? "p-5" : "p-3.5")}>
        <div className="text-[11px] font-medium tracking-wide uppercase opacity-85">{fmtDate(e.happened_on, { day: "numeric", month: "short", year: "numeric" })}{e.place ? ` · ${e.place.split(",")[0]}` : ""}</div>
        <div className={cx("font-display mt-1 leading-tight font-medium", big ? "text-[26px]" : "text-[17px]")}>{e.title}</div>
        {e.rating && (
          <div className="mt-1.5 flex gap-0.5">
            {Array.from({ length: e.rating }).map((_, i) => <Star key={i} className="size-3 fill-current text-glow" />)}
          </div>
        )}
        {big && e.story && <p className="mt-2 line-clamp-2 max-w-md text-sm opacity-85">{e.story}</p>}
      </div>
    </button>
  );
}

/* ------------------------------------------------------------------ detail sheet */

function Gallery({ photos, coverId }: { photos: Att[]; coverId?: string | null }) {
  const ordered = useMemo(() => [...photos].sort((a, b) => (a.id === coverId ? -1 : b.id === coverId ? 1 : 0)), [photos, coverId]);
  const [idx, setIdx] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  return (
    <div className="relative">
      <div
        ref={strip}
        onScroll={(e) => setIdx(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="no-scrollbar flex aspect-[4/3] snap-x snap-mandatory overflow-x-auto sm:aspect-[16/10]"
      >
        {ordered.map((p) => (
          <Photo key={p.id} id={p.id} alt={p.filename} className="h-full w-full shrink-0 snap-center" />
        ))}
      </div>
      {ordered.length > 1 && (
        <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
          {ordered.map((p, i) => (
            <button key={p.id} aria-label={`Photo ${i + 1}`} onClick={() => strip.current?.scrollTo({ left: i * strip.current.clientWidth, behavior: "smooth" })} className={cx("h-1.5 rounded-full bg-white transition-all duration-300", i === idx ? "w-5 opacity-100" : "w-1.5 opacity-60")} />
          ))}
        </div>
      )}
    </div>
  );
}

function ExperienceDetail({ e, photos, onClose, onEdit }: { e: any; photos: Att[]; onClose: () => void; onEdit: () => void }) {
  const qc = useQueryClient();
  const crud = useCrud("/experiences", ["/leisure/summary"]);
  const [busy, setBusy] = useState<number | null>(null);
  const [pending, setPending] = useState<File[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const [err, setErr] = useState<unknown>(null);
  const refreshPhotos = () => qc.invalidateQueries({ queryKey: ["/attachments", "experience"] });

  const addPhotos = async (files: File[]) => {
    setPending(files);
    setErr(null);
    try {
      const done = await uploadPhotos(e.id, files, setBusy);
      if (!e.cover_id && !photos.length && done[0]) await crud.update.mutateAsync({ id: e.id, data: { cover_id: done[0].id } });
      haptic(12);
    } catch (x) {
      setErr(x);
    } finally {
      setBusy(null);
      setPending([]);
      refreshPhotos();
      qc.invalidateQueries({ queryKey: ["/leisure/summary"] });
    }
  };

  return (
    <div>
      <div className="relative">
        {photos.length ? <Gallery photos={photos} coverId={e.cover_id} /> : <div className="postcard hue-travel grid aspect-[16/9] place-items-center text-6xl">{KIND[e.kind]?.emoji}</div>}
        <button onClick={onClose} aria-label="Close" className="press absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-black/45 text-white backdrop-blur">
          <X className="size-[18px]" />
        </button>
      </div>
      <div className="space-y-5 p-5 sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
            <Badge tone="hue">{KIND[e.kind]?.emoji} {KIND[e.kind]?.label.replace(/s$/, "")}</Badge>
            <span>{fmtDate(e.happened_on, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}{e.end_date ? ` – ${fmtDate(e.end_date, { day: "numeric", month: "short" })}` : ""}</span>
          </div>
          <h3 className="font-display mt-2 text-[28px] leading-tight font-medium">{e.title}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-ink-2">
            {(e.place || e.country) && <span className="flex items-center gap-1.5"><MapPin className="size-4 text-hue" />{[e.place, e.country].filter(Boolean).join(", ")}</span>}
            {e.companions && <span className="flex items-center gap-1.5"><Users className="size-4 text-hue" />{e.companions}</span>}
            {e.spent && <span className="flex items-center gap-1.5"><Wallet className="size-4 text-hue" />{money(e.spent)}</span>}
          </div>
          <div className="mt-3 flex items-center gap-3">
            <Stars size={22} value={e.rating} onChange={(v) => crud.update.mutate({ id: e.id, data: { rating: v } })} />
            <button
              onClick={() => { haptic(8); crud.update.mutate({ id: e.id, data: { favorite: !e.favorite } }); }}
              aria-pressed={e.favorite}
              aria-label="Favourite"
              className={cx("press grid size-9 place-items-center rounded-full", e.favorite ? "bg-[color-mix(in_oklab,var(--hue-movies)_14%,transparent)]" : "text-ink-3 hover:bg-surface-2")}
            >
              <Heart className={cx("size-5 transition-transform duration-300", e.favorite && "scale-110 fill-[var(--hue-movies)] text-[var(--hue-movies)]")} />
            </button>
          </div>
        </div>

        {e.story && <p className="text-[15px] leading-relaxed whitespace-pre-line text-ink-2">{e.story}</p>}
        {e.tags?.length > 0 && <div className="flex flex-wrap gap-1.5">{e.tags.map((t: string) => <Badge key={t} tone="hue">#{t}</Badge>)}</div>}

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[13px] font-semibold text-ink-2">Photos · {photos.length}</span>
            {sel && (
              <span className="fade-in flex gap-1.5">
                {e.cover_id !== sel && <Button size="sm" variant="soft" onClick={async () => { await crud.update.mutateAsync({ id: e.id, data: { cover_id: sel } }); setSel(null); }}>Make cover</Button>}
                <Button size="sm" variant="ghost" className="text-bad" icon={<Trash2 className="size-3.5" />} onClick={async () => { await del(`/attachments/${sel}`); if (e.cover_id === sel) await crud.update.mutateAsync({ id: e.id, data: { cover_id: null } }); setSel(null); refreshPhotos(); }}>Delete</Button>
              </span>
            )}
          </div>
          {photos.length > 0 && (
            <div className="mb-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {photos.map((p) => (
                <button key={p.id} onClick={() => setSel(sel === p.id ? null : p.id)} aria-pressed={sel === p.id} className={cx("press relative aspect-square overflow-hidden rounded-xl ring-offset-2 ring-offset-surface", sel === p.id && "ring-2 ring-accent")}>
                  <Photo id={p.id} className="absolute inset-0" />
                  {e.cover_id === p.id && <span className="absolute bottom-1 left-1 rounded-full bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white">Cover</span>}
                </button>
              ))}
              {pending.map((f, i) => <div key={f.name + i} className="skeleton aspect-square rounded-xl" aria-label="Uploading" />)}
            </div>
          )}
          {photos.length === 0 && pending.length > 0 && <div className="mb-3 grid grid-cols-4 gap-2">{pending.map((f, i) => <div key={f.name + i} className="skeleton aspect-square rounded-xl" />)}</div>}
          {busy === null ? <PickButtons compact onFiles={addPhotos} /> : <p className="text-sm text-ink-3">Uploading {busy + 1} of {pending.length}…</p>}
          <div className="mt-2"><ErrorNote error={err} /></div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
          <Button
            variant="ghost"
            className={cx(confirmDel ? "bg-bad/10 text-bad" : "text-ink-3")}
            icon={<Trash2 className="size-4" />}
            onClick={async () => {
              if (!confirmDel) return setConfirmDel(true);
              await crud.remove.mutateAsync(e.id);
              refreshPhotos();
              onClose();
            }}
          >
            {confirmDel ? "Tap again to delete" : "Delete"}
          </Button>
          <Button variant="primary" icon={<Pencil className="size-4" />} onClick={onEdit}>Edit</Button>
        </div>
      </div>
    </div>
  );
}

function ExperienceEditor({ initial, onSaved, onCancel }: { initial: any; onSaved: (e: any) => void; onCancel: () => void }) {
  const crud = useCrud("/experiences", ["/leisure/summary"]);
  const qc = useQueryClient();
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState<number | null>(null);
  return (
    <div className="p-5 sm:p-6">
      <div className="grabber sm:hidden" />
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-display text-xl font-medium">{initial.id ? "Edit moment" : "New moment"}</h3>
        <button onClick={onCancel} className="press grid size-9 place-items-center rounded-full bg-surface-2 text-ink-2" aria-label="Close"><X className="size-[18px]" /></button>
      </div>
      {!initial.id && (
        <div className="mb-5">
          <PendingPhotos files={files} setFiles={setFiles} busyIndex={busy} />
        </div>
      )}
      <EntityForm
        fields={fields}
        initial={initial}
        submitLabel={busy !== null ? `Uploading ${busy + 1}/${files.length}` : initial.id ? "Save" : files.length ? `Save with ${files.length} photo${files.length > 1 ? "s" : ""}` : "Save moment"}
        onSubmit={async (data) => {
          const saved: any = initial.id ? await crud.update.mutateAsync({ id: initial.id, data }) : await crud.create.mutateAsync(data);
          if (files.length) {
            try {
              const ups = await uploadPhotos(saved.id, files, setBusy);
              if (ups[0]) Object.assign(saved, await patch(`/experiences/${saved.id}`, { cover_id: ups[0].id }));
            } finally {
              setBusy(null);
              qc.invalidateQueries({ queryKey: ["/attachments", "experience"] });
              qc.invalidateQueries({ queryKey: ["/experiences"] });
            }
          }
          haptic(12);
          onSaved(saved);
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ page */

export default function Travel() {
  const [sp, setSp] = useSearchParams();
  const [kind, setKind] = useState("");
  const [fav, setFav] = useState(false);
  const [q, setQ] = useState("");
  const list = useList("/experiences", qs({ kind, q, favorite: fav || undefined, limit: 500 }));
  const atts = useQuery<Att[]>({ queryKey: ["/attachments", "experience"], queryFn: () => get(`/attachments${qs({ entity_type: "experience" })}`) });
  const byExp = useMemo(() => {
    const m: Record<string, Att[]> = {};
    (atts.data || []).forEach((a) => (m[a.entity_id] ||= []).push(a));
    return m;
  }, [atts.data]);

  const [openId, setOpenId] = useState<string | null>(sp.get("open"));
  const [mode, setMode] = useState<"view" | "edit">("view");
  const [draft, setDraft] = useState<any | null>(null);
  const from = useRef<HTMLElement | null>(null);
  const open = (list.data || []).find((x: any) => x.id === openId);

  useEffect(() => {
    if (sp.get("open")) {
      sp.delete("open");
      setSp(sp, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const show = (e: any, el: HTMLElement) => {
    from.current = el;
    setMode("view");
    morphOpen(el, () => setOpenId(e.id));
  };
  const close = () => morphClose(from.current, () => { setOpenId(null); setMode("view"); });

  const items = list.data || [];
  // Bento rhythm: favourites and every 5th card get the big 2×2 slot.
  const bigIds = new Set(items.filter((e: any, i: number) => e.favorite || i % 5 === 0).slice(0, 3).map((e: any) => e.id));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="no-scrollbar -mx-1 flex flex-1 gap-1.5 overflow-x-auto px-1 py-0.5">
          <Chip active={!kind && !fav} onClick={() => { setKind(""); setFav(false); }}>All</Chip>
          <Chip active={fav} onClick={() => setFav(!fav)}><Heart className="size-3.5" />Favourites</Chip>
          {KINDS.map((k) => (
            <Chip key={k.id} active={kind === k.id} onClick={() => setKind(kind === k.id ? "" : k.id)}>{k.emoji} {k.label}</Chip>
          ))}
        </div>
        <Input placeholder="Search places, stories…" value={q} onChange={(e) => setQ(e.target.value)} className="sm:max-w-[240px]" />
        <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setDraft({ kind: "daily", happened_on: todayIso() })}>Moment</Button>
      </div>

      {list.isLoading ? (
        <Loading variant="grid" />
      ) : items.length === 0 ? (
        <div className="hue-travel">
          <Empty icon={<Camera className="size-5" />} title={q || kind || fav ? "Nothing matches" : "Your first moment"} hint="A trip, a great meal, a walk in the rain. Add a few photos from your phone and a line about why it mattered." action={<Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setDraft({ kind: "daily", happened_on: todayIso() })}>Add a moment</Button>} />
        </div>
      ) : (
        <div className="stagger grid grid-flow-row-dense auto-rows-[minmax(0,auto)] grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {items.map((e: any) => (
            <ExperienceCard key={e.id} e={e} photos={byExp[e.id] || []} big={bigIds.has(e.id)} onOpen={(el) => show(e, el)} />
          ))}
        </div>
      )}

      <Modal open={!!open} onClose={close} title={open?.title || "Moment"} wide morph bare>
        {open && (mode === "view" ? (
          <ExperienceDetail e={open} photos={byExp[open.id] || []} onClose={close} onEdit={() => setMode("edit")} />
        ) : (
          <ExperienceEditor initial={open} onCancel={() => setMode("view")} onSaved={() => setMode("view")} />
        ))}
      </Modal>
      <Modal open={!!draft} onClose={() => setDraft(null)} title="New moment" wide bare>
        {draft && <ExperienceEditor initial={draft} onCancel={() => setDraft(null)} onSaved={(e) => { setDraft(null); setOpenId(e.id); }} />}
      </Modal>
    </div>
  );
}
