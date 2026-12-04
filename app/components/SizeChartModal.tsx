"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { CloseIcon } from "./icons";
import { SizeChartTable } from "./SizeChartTable";
import { useFocusTrap } from "../lib/useFocusTrap";

export function SizeChartModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="size-chart"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal
            aria-labelledby="size-chart-title"
            className="flex max-h-[calc(100vh-32px)] w-full max-w-[1120px] flex-col gap-6 overflow-hidden bg-white p-6 md:p-10"
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 id="size-chart-title" className="text-[28px] leading-[1.2] md:text-[32px]">
                Size chart
              </h2>
              <button
                type="button"
                data-autofocus
                aria-label="Close size chart"
                onClick={onClose}
                className="flex size-10 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-surface"
              >
                <CloseIcon className="size-4" />
              </button>
            </div>
            <div className="min-h-0 overflow-y-auto">
              <SizeChartTable />
            </div>
            <p className="text-sm text-muted">
              Between sizes?{" "}
              <Link href="/size-chart" className="text-black underline underline-offset-4">
                See how to measure and our made-to-measure service
              </Link>
              .
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
