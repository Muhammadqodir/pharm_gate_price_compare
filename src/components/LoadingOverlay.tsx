"use client";

import { useEffect, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface LoadingOverlayProps {
  show: boolean;
  /** "parse" shows real progress; "compare" animates automatically */
  mode: "parse" | "compare";
  /** 0-100 for parse mode */
  progress?: number;
  /** e.g. "Reading pharmacy_a.xlsx (2 / 4)" */
  label?: string;
}

const STEPS_COMPARE = [
  "Loading product names…",
  "Building fuzzy index…",
  "Matching across files…",
  "Calculating price spreads…",
  "Sorting results…",
];

export function LoadingOverlay({
  show,
  mode,
  progress = 0,
  label,
}: LoadingOverlayProps) {
  const [fakeProgress, setFakeProgress] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);

  // Animate fake progress for compare mode
  useEffect(() => {
    if (!show || mode !== "compare") {
      setFakeProgress(0);
      setStepIdx(0);
      return;
    }
    setFakeProgress(0);
    setStepIdx(0);

    let current = 0;
    const tick = setInterval(() => {
      // Exponential ease: fast at start, slow near 90
      const remaining = 90 - current;
      current += Math.max(1, remaining * 0.12);
      if (current >= 90) {
        current = 90;
        clearInterval(tick);
      }
      setFakeProgress(Math.round(current));
    }, 60);

    const stepTick = setInterval(() => {
      setStepIdx((i) => Math.min(i + 1, STEPS_COMPARE.length - 1));
    }, 350);

    return () => {
      clearInterval(tick);
      clearInterval(stepTick);
    };
  }, [show, mode]);

  if (!show) return null;

  const displayProgress = mode === "compare" ? fakeProgress : progress;
  const displayLabel =
    mode === "compare" ? STEPS_COMPARE[stepIdx] : (label ?? "Parsing file…");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-sm">
      <div className="w-full max-w-sm mx-4 rounded-2xl border bg-background shadow-2xl p-8 space-y-6">
        {/* Animated icon */}
        <div className="flex justify-center">
          <div className="relative flex h-16 w-16 items-center justify-center">
            {/* Spinning ring */}
            <svg
              className="absolute inset-0 animate-spin"
              viewBox="0 0 64 64"
              fill="none"
            >
              <circle
                cx="32"
                cy="32"
                r="28"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="44 132"
                className="text-primary"
              />
            </svg>
            {/* Counter ring */}
            <svg
              className="absolute inset-0 -rotate-90"
              viewBox="0 0 64 64"
              fill="none"
            >
              <circle
                cx="32"
                cy="32"
                r="28"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={`${(displayProgress / 100) * 176} 176`}
                className="text-primary/30 transition-all duration-300"
              />
            </svg>
            {/* Percentage */}
            <span className="text-sm font-bold tabular-nums text-primary">
              {displayProgress}%
            </span>
          </div>
        </div>

        {/* Title */}
        <div className="text-center space-y-1">
          <p className="font-semibold text-sm">
            {mode === "compare" ? "Comparing prices…" : "Parsing files…"}
          </p>
          <p
            className={cn(
              "text-xs text-muted-foreground min-h-[1rem] transition-all duration-200",
              "animate-in fade-in slide-in-from-bottom-1"
            )}
            key={displayLabel}
          >
            {displayLabel}
          </p>
        </div>

        {/* Progress bar */}
        <div className="space-y-1.5">
          <Progress
            value={displayProgress}
            className="h-2 transition-all duration-300"
          />
          {mode === "parse" && label && (
            <p className="text-[10px] text-muted-foreground text-right tabular-nums">
              {displayProgress}% complete
            </p>
          )}
        </div>

        {/* Pulse dots */}
        <div className="flex justify-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce"
              style={{ animationDelay: `${i * 150}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
