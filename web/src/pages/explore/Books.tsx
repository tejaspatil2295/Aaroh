import { useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, BookmarkPlus, Check, Headphones, Plus, Quote, Tablet } from "lucide-react";
import { post, qs } from "../../api/client";
import { EntityForm, type FieldDef } from "../../components/EntityForm";
import { Badge, Button, Card, Chip, Empty, Input, Loading, Modal, Progress, Stars, Ticker, cx } from "../../components/ui";
import { coverStyle } from "../../lib/covers";
import { fmtDate, todayIso } from "../../lib/format";
import { useCrud, useList } from "../../lib/hooks";
import { haptic, morphClose, morphOpen } from "../../lib/motion";

const fields: FieldDef[] = [
  { name: "title", label: "Title", required: true },
  { name: "author", label: "Author", half: true },
  { name: "genre", label: "Genre", half: true },
  { name: "status", label: "Shelf", type: "select", options: [{ value: "want", label: "Want to read" }, { value: "reading", label: "Reading" }, { value: "finished", label: "Finished" }, { value: "abandoned", label: "Abandoned" }], required: true, half: true },
  { name: "format", label: "Format", type: "select", options: [{ value: "paper", label: "Paper" }, { value: "ebook", label: "E-book" }, { value: "audio", label: "Audiobook" }], required: true, half: true },
  { name: "pages_total", label: "Pages", type: "number", half: true, min: 1 },
  { name: "pages_read", label: "Pages read", type: "number", half: true, min: 0 },
  { name: "started_on", label: "Started", type: "date", half: true },
  { name: "finished_on", label: "Finished", type: "date", half: true },
  { name: "rating", label: "Your rating", type: "stars" },
  { name: "notes", label: "Notes", type: "textarea" },
  { name: "quotes", label: "Favourite lines", type: "lines" },
  { name: "favorite", label: "One of my favourites", type: "checkbox" },
];

const FORMAT_ICON = { paper: BookOpen, ebook: Tablet, audio: Headphones } as const;

function Cover({ b, className }: { b: any; className?: string }) {
  return (
    <div className={cx("relative overflow-hidden rounded-r-xl rounded-l-[5px] shadow-[var(--shadow-2)]", className)} style={coverStyle(b.title + b.author)}>
      <div className="absolute inset-y-0 left-0 w-2.5 bg-black/25" />
      <div className="absolute inset-y-0 left-2.5 w-px bg-white/20" />
      <div className="flex h-full flex-col justify-between p-3 pl-5">
        <div className="font-display line-clamp-4 text-[15px] leading-[1.1] font-medium">{b.title}</div>
        <div className="line-clamp-1 text-[10px] font-medium tracking-wide uppercase opacity-80">{b.author}</div>
      </div>
    </div>
  );
}

function ReadingCard({ b, onOpen, onFinished }: { b: any; onOpen: (el: HTMLElement) => void; onFinished: (b: any) => void }) {
  const qc = useQueryClient();
  const ref = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const total = b.pages_total || 0;
  const Icon = FORMAT_ICON[b.format as keyof typeof FORMAT_ICON] ?? BookOpen;
  const set = async (n: number) => {
    setBusy(true);
    try {
      const r: any = await post(`/books/${b.id}/progress`, { pages_read: Math.max(0, n) });
      haptic(r.status === "finished" ? 20 : 8);
      qc.invalidateQueries({ queryKey: ["/books"] });
      qc.invalidateQueries({ queryKey: ["/leisure/summary"] });
      if (r.status === "finished") onFinished(r);
    } finally {
      setBusy(false);
      setPages("");
    }
  };
  return (
    <div ref={ref} className="tile hue-books flex gap-4 p-4 sm:p-5">
      <button onClick={() => onOpen(ref.current!)} className="press shrink-0" aria-label={`Open ${b.title}`}>
        <Cover b={b} className="h-[132px] w-[88px]" />
      </button>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-hue uppercase"><Icon className="size-3.5" />Reading</div>
        <div className="font-display mt-1 line-clamp-2 text-lg leading-tight font-medium">{b.title}</div>
        <div className="text-xs text-ink-3">{b.author}</div>
        <div className="mt-auto pt-3">
          <div className="mb-1.5 flex items-baseline justify-between text-xs">
            <span className="font-semibold text-ink tabular-nums"><Ticker>{total ? Math.round((b.pages_read / total) * 100) : 0}</Ticker>%</span>
            <span className="text-ink-3 tabular-nums">p. {b.pages_read}{total ? ` of ${total}` : ""}</span>
          </div>
          <Progress hue="books" value={total ? b.pages_read / total : 0} />
          <form className="mt-3 flex flex-wrap items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); if (pages) set(Number(pages)); }}>
            <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => set(b.pages_read + 10)}>+10</Button>
            <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => set(b.pages_read + 25)}>+25</Button>
            <Input inputMode="numeric" placeholder="Page" aria-label="Current page" value={pages} onChange={(e) => setPages(e.target.value.replace(/\D/g, ""))} className="h-8 w-[72px] px-2 text-[13px] sm:h-8" />
            {total > 0 && <Button type="button" size="sm" variant="ghost" className="ml-auto text-hue" disabled={busy} onClick={() => set(total)} icon={<Check className="size-3.5" />}>Done</Button>}
          </form>
        </div>
      </div>
    </div>
  );
}

export default function Books() {
  const [shelf, setShelf] = useState<string>("");
  const [q, setQ] = useState("");
  const list = useList("/books", qs({ q, limit: 500 }));
  const crud = useCrud("/books", ["/leisure/summary"]);
  const [edit, setEdit] = useState<any | null>(null);
  const [celebrate, setCelebrate] = useState<any | null>(null);
  const from = useRef<HTMLElement | null>(null);
  const items = list.data || [];
  const reading = items.filter((b: any) => b.status === "reading");
  const year = new Date().getFullYear();
  const finishedYear = items.filter((b: any) => b.status === "finished" && b.finished_on?.startsWith(String(year)));
  const quote = useMemo(() => {
    const all = items.flatMap((b: any) => (b.quotes || []).map((t: string) => ({ t, b })));
    return all.length ? all[new Date().getDate() % all.length] : null;
  }, [items]);

  const open = (b: any, el: HTMLElement) => {
    from.current = el;
    morphOpen(el, () => setEdit(b));
  };
  const close = () => (edit?.id ? morphClose(from.current, () => setEdit(null)) : setEdit(null));

  const shelves: [string, string, any[]][] = [
    ["want", "Want to read", items.filter((b: any) => b.status === "want")],
    ["finished", "Finished", items.filter((b: any) => b.status === "finished").sort((a: any, b: any) => (b.finished_on || "").localeCompare(a.finished_on || ""))],
    ["abandoned", "Set aside", items.filter((b: any) => b.status === "abandoned")],
  ];

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="no-scrollbar -mx-1 flex flex-1 gap-1.5 overflow-x-auto px-1 py-0.5">
          <Chip active={!shelf} onClick={() => setShelf("")}>All shelves</Chip>
          {shelves.map(([id, label]) => <Chip key={id} active={shelf === id} onClick={() => setShelf(shelf === id ? "" : id)}>{label}</Chip>)}
        </div>
        <Input placeholder="Search books, authors…" value={q} onChange={(e) => setQ(e.target.value)} className="sm:max-w-[240px]" />
        <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setEdit({ status: "want", format: "paper", pages_read: 0 })}>Book</Button>
      </div>

      {list.isLoading ? (
        <Loading variant="grid" />
      ) : items.length === 0 ? (
        <Empty icon={<BookmarkPlus className="size-5" />} title={q ? "No books match" : "Build your shelf"} hint="Track what you're reading page by page, keep the lines that stayed with you." action={<Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setEdit({ status: "want", format: "paper", pages_read: 0 })}>Add a book</Button>} />
      ) : (
        <div className="space-y-8">
          {!shelf && (
            <div className="stagger grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
              {reading.map((b: any) => <ReadingCard key={b.id} b={b} onOpen={(el) => open(b, el)} onFinished={setCelebrate} />)}
              <Card hue="books" icon={<BookOpen className="size-3.5" />} title={`${year} in books`}>
                <div className="flex items-end gap-6">
                  <div>
                    <div className="text-[34px] leading-none font-semibold tabular-nums"><Ticker>{finishedYear.length}</Ticker></div>
                    <div className="mt-1 text-xs text-ink-3">finished</div>
                  </div>
                  <div>
                    <div className="text-[34px] leading-none font-semibold tabular-nums"><Ticker>{finishedYear.reduce((s: number, b: any) => s + (b.pages_total || 0), 0).toLocaleString("en-IN")}</Ticker></div>
                    <div className="mt-1 text-xs text-ink-3">pages</div>
                  </div>
                </div>
                {quote && (
                  <figure className="mt-5 border-t border-hue/15 pt-4">
                    <Quote className="mb-1.5 size-4 text-hue" />
                    <blockquote className="font-display text-[15px] leading-snug italic">{quote.t}</blockquote>
                    <figcaption className="mt-1.5 text-xs text-ink-3">{quote.b.author}, <span className="italic">{quote.b.title}</span></figcaption>
                  </figure>
                )}
              </Card>
            </div>
          )}

          {shelves.filter(([id, , bs]) => (shelf ? id === shelf : bs.length > 0)).map(([id, label, bs]) => (
            <section key={id}>
              <h2 className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-ink-2">{label}<Badge>{bs.length}</Badge></h2>
              {bs.length === 0 ? <p className="text-sm text-ink-3">Nothing on this shelf yet.</p> : (
                <div className="stagger grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                  {bs.map((b: any) => <ShelfBook key={b.id} b={b} onOpen={(el) => open(b, el)} />)}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      <Modal open={!!edit} onClose={close} title={edit?.id ? edit.title : "Add a book"} wide morph={!!edit?.id}>
        {edit && (
          <EntityForm
            key={edit.id || "new"}
            fields={fields}
            initial={edit}
            onSubmit={async (data) => {
              if (data.status === "finished") {
                data.finished_on ||= todayIso();
                if (data.pages_total && !data.pages_read) data.pages_read = data.pages_total;
              }
              if (data.status === "reading") data.started_on ||= todayIso();
              edit.id ? await crud.update.mutateAsync({ id: edit.id, data }) : await crud.create.mutateAsync(data);
              haptic(10);
              close();
            }}
            onDelete={edit.id ? async () => { await crud.remove.mutateAsync(edit.id); setEdit(null); } : undefined}
          />
        )}
      </Modal>

      <Modal open={!!celebrate} onClose={() => setCelebrate(null)} title="Finished!">
        {celebrate && (
          <div className="text-center">
            <Cover b={celebrate} className="mx-auto mb-4 h-[150px] w-[100px]" />
            <p className="text-sm text-ink-2">That's {finishedYear.length + (finishedYear.some((b: any) => b.id === celebrate.id) ? 0 : 1)} book{finishedYear.length ? "s" : ""} this year. How was it?</p>
            <Stars size={34} className="mt-3 justify-center" value={celebrate.rating} onChange={async (v) => { await crud.update.mutateAsync({ id: celebrate.id, data: { rating: v } }); setTimeout(() => setCelebrate(null), 250); }} />
          </div>
        )}
      </Modal>
    </div>
  );
}

function ShelfBook({ b, onOpen }: { b: any; onOpen: (el: HTMLElement) => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <button ref={ref} onClick={() => onOpen(ref.current!)} className="group text-left">
      <Cover b={b} className="aspect-[2/3] w-full transition-transform duration-300 group-hover:-translate-y-1 group-active:scale-[.97]" />
      <div className="mt-2 line-clamp-1 text-[13px] font-medium">{b.title}</div>
      <div className="flex items-center justify-between gap-1">
        <span className="line-clamp-1 text-[11px] text-ink-3">{b.author}</span>
        {b.status === "finished" && b.rating ? <Stars size={10} value={b.rating} /> : b.finished_on ? <span className="text-[11px] text-ink-3">{fmtDate(b.finished_on)}</span> : null}
      </div>
    </button>
  );
}
