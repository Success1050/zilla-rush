"use client";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

/** A native dialog, so focus trapping and the Escape key come from the browser. */
export function Modal({ title, onClose, children }: { title: string; onClose?: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose?.(); }} className="m-auto w-full max-w-sm overflow-visible bg-transparent px-4 text-white backdrop:bg-ink/60">
      <motion.div initial={{ scale: 0.8, opacity: 0, y: 30 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 380, damping: 26 }} className="panel relative flex max-h-[88dvh] flex-col gap-3 p-5">
        <div className="flex min-h-11 items-center justify-center">
          <h2 className="font-display text-3xl font-bold">{title}</h2>
          {onClose && <button onClick={onClose} aria-label="Close" className="btn absolute right-4 size-11 bg-line px-0"><X size={20} /></button>}
        </div>
        {children}
      </motion.div>
    </dialog>
  );
}
