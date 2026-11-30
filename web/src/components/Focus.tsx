import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, X } from "lucide-react";
import { Button, CompleteCheck, Modal, Ring } from "./ui";
import { haptic } from "../lib/motion";

/**
 * Focus view: one task, one timer. Opened with a shared-element morph from the task that
 * launched it (the caller wraps open/close in morphOpen/morphClose).
 */
export function FocusView({ task, minutes = 25, onClose, onComplete }: { task: any | null; minutes?: number; onClose: () => void; onComplete: (id: string) => Promise<unknown> | void }) {
  const total = (task?.estimate_minutes && task.estimate_minutes <= 90 ? task.estimate_minutes : minutes) * 60;
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const tick = useRef<number | null>(null);

  useEffect(() => {
    setLeft(total);
    setRunning(false);
    setDone(false);
  }, [task?.id, total]);

  useEffect(() => {
    if (!running) return;
    const end = Date.now() + left * 1000;
    tick.current = window.setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        setRunning(false);
        haptic(40);
      }
    }, 250);
    return () => {
      if (tick.current) clearInterval(tick.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <Modal open={!!task} onClose={onClose} title="Focus" morph bare>
      {task && (
        <div className="tile hue-plan relative overflow-hidden rounded-none border-0 px-6 pt-6 pb-8 sm:px-8">
          <div className="flex items-start justify-between gap-3">
            <div className="text-[12px] font-semibold tracking-wider text-hue uppercase">Focus session</div>
            <button onClick={onClose} className="press grid size-9 place-items-center rounded-full bg-surface/70 text-ink-2" aria-label="Close focus">
              <X className="size-[18px]" />
            </button>
          </div>
          <h3 className="font-display mt-2 text-[26px] leading-tight font-medium">{task.title}</h3>
          {task.description && <p className="mt-2 line-clamp-3 text-sm text-ink-2">{task.description}</p>}

          <div className="mt-8 grid place-items-center">
            <Ring value={left / total} size={208} stroke={10} color="var(--hue)">
              <div>
                <div className="text-[44px] leading-none font-semibold tracking-tight tabular-nums" aria-live="polite">
                  {mm}:{ss}
                </div>
                <div className="mt-2 text-xs text-ink-3">{left === 0 ? "Session complete" : running ? "Stay with it" : "Ready when you are"}</div>
              </div>
            </Ring>
          </div>

          <div className="mt-8 flex items-center justify-center gap-3">
            <Button variant="secondary" size="lg" className="rounded-full" aria-label="Reset timer" onClick={() => { setRunning(false); setLeft(total); }} icon={<RotateCcw className="size-4" />} />
            <Button variant="primary" size="lg" className="min-w-36 rounded-full" onClick={() => { haptic(8); setRunning(!running); }} icon={running ? <Pause className="size-4" /> : <Play className="size-4" />}>
              {running ? "Pause" : left < total ? "Resume" : "Start"}
            </Button>
          </div>
          <div className="mt-6 flex items-center justify-center gap-2.5 text-sm text-ink-2">
            <CompleteCheck
              size={28}
              done={done || task.status === "done"}
              label={`Complete ${task.title}`}
              onToggle={() => {
                if (done) return;
                setDone(true);
                setRunning(false);
                Promise.resolve(onComplete(task.id)).then(() => setTimeout(onClose, 450));
              }}
            />
            Mark as done
          </div>
        </div>
      )}
    </Modal>
  );
}
