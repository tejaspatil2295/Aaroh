import { useEffect, useState } from "react";
import { api } from "../api/client";
import { cx } from "./ui";

/**
 * Photos are private, so they are fetched with the user's token and shown from a blob URL.
 * Each photo is downloaded once per app session (and the server marks it immutable, so the
 * WebView's HTTP cache usually answers even that request).
 */
const cache = new Map<string, Promise<string>>();
export function photoUrl(id: string): Promise<string> {
  let p = cache.get(id);
  if (!p) {
    p = api<Response>(`/attachments/${id}/file`, { raw: true })
      .then((r) => r.blob())
      .then((b) => URL.createObjectURL(b));
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}

export function usePhoto(id?: string | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return setUrl(null);
    let alive = true;
    photoUrl(id).then((u) => alive && setUrl(u), () => undefined);
    return () => {
      alive = false;
    };
  }, [id]);
  return url;
}

/** A photo that fades in over a tinted placeholder (never a spinner). */
export function Photo({ id, alt = "", className, style }: { id?: string | null; alt?: string; className?: string; style?: React.CSSProperties }) {
  const url = usePhoto(id);
  const [loaded, setLoaded] = useState(false);
  return (
    <div className={cx("photo relative overflow-hidden", !loaded && "skeleton rounded-none", className)} style={style}>
      {url && <img src={url} alt={alt} data-loaded={loaded} onLoad={() => setLoaded(true)} className="absolute inset-0 size-full object-cover" draggable={false} />}
    </div>
  );
}

/**
 * Shrink a phone photo before upload: longest side 1600 px, JPEG ~82%. A 4 MB camera shot
 * becomes ~250–400 KB, which keeps the free Postgres tier from filling up.
 * Falls back to the original file if the browser can't decode it (e.g. HEIC on desktop).
 */
export async function compressImage(file: File, max = 1600, quality = 0.82): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/jpeg", quality));
    if (!blob || (blob.size >= file.size && file.type === "image/jpeg")) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}
