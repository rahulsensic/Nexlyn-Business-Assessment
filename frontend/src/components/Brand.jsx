import React from "react";

export const NexlynMark = ({ className = "h-7 w-7" }) => (
  <svg
    viewBox="0 0 32 32"
    className={className}
    fill="none"
    aria-hidden="true"
  >
    <rect x="0.5" y="0.5" width="31" height="31" rx="6" stroke="#D4A017" />
    <path
      d="M9 23 V9 L23 23 V9"
      stroke="#D4A017"
      strokeWidth="1.75"
      strokeLinecap="square"
      fill="none"
    />
  </svg>
);

export const Wordmark = ({ small = false }) => (
  <div className="flex items-center gap-2.5" data-testid="brand-wordmark">
    <NexlynMark className={small ? "h-5 w-5" : "h-7 w-7"} />
    <div className="leading-tight">
      <div
        className={`font-serif tracking-tight ${small ? "text-base" : "text-lg"} text-white`}
      >
        Nexlyn
      </div>
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground -mt-0.5">
        Process Architect™
      </div>
    </div>
  </div>
);
