import { lazy, Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { BookOpen, Compass, Film } from "lucide-react";
import { get } from "../api/client";
import { Loading, PageHeader, Tabs } from "../components/ui";
import { withTransition } from "../lib/motion";

const Travel = lazy(() => import("./explore/Travel"));
const Movies = lazy(() => import("./explore/Movies"));
const Books = lazy(() => import("./explore/Books"));

type Tab = "travel" | "movies" | "books";
const HUE: Record<Tab, "travel" | "movies" | "books"> = { travel: "travel", movies: "movies", books: "books" };

export default function Explore() {
  const [sp, setSp] = useSearchParams();
  const tab = (sp.get("tab") as Tab) || "travel";
  const s = useQuery<any>({ queryKey: ["/leisure/summary"], queryFn: () => get("/leisure/summary") });
  const sub = s.data
    ? tab === "travel"
      ? `${s.data.experiences.this_year} moments in ${s.data.year} · ${s.data.experiences.places} places · ${s.data.experiences.photos} photos`
      : tab === "movies"
        ? `${s.data.movies.watched_this_year} watched in ${s.data.year} · ${s.data.movies.watchlist} on your watchlist`
        : `${s.data.books.finished_this_year} finished in ${s.data.year} · ${s.data.books.reading.length} on the go`
    : " ";

  return (
    <div className={`hue-${HUE[tab]}`}>
      <PageHeader hue={HUE[tab]} eyebrow="Explore" icon={<Compass className="size-3.5" />} title={tab === "travel" ? "Travel & moments" : tab === "movies" ? "Movies & shows" : "Books"} subtitle={sub} />
      <div className="mb-5">
        <Tabs<Tab>
          value={tab}
          onChange={(t) => withTransition(() => setSp({ tab: t }))}
          tabs={[
            { id: "travel", label: <span className="flex items-center gap-1.5"><Compass className="size-3.5" />Travel</span> },
            { id: "movies", label: <span className="flex items-center gap-1.5"><Film className="size-3.5" />Movies</span> },
            { id: "books", label: <span className="flex items-center gap-1.5"><BookOpen className="size-3.5" />Books</span> },
          ]}
        />
      </div>
      <Suspense fallback={<Loading variant="grid" />}>
        {tab === "travel" && <Travel />}
        {tab === "movies" && <Movies />}
        {tab === "books" && <Books />}
      </Suspense>
    </div>
  );
}
