"use client";

import { MedNexaAvatar } from "./mednexa-logo";

export function TypingIndicator({ label = "MedNexa is typing..." }) {
  return (
    <div className="flex items-end gap-2.5">
      <MedNexaAvatar size="sm" className="mb-0.5" />
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-emerald-900/10 bg-white px-4 py-3 shadow-sm dark:border-white/10 dark:bg-slate-900">
          <span className="flex items-center gap-1">
            <span
              className="h-2 w-2 animate-bounce rounded-full bg-emerald-500"
              style={{ animationDelay: "0ms", animationDuration: "1s" }}
            />
            <span
              className="h-2 w-2 animate-bounce rounded-full bg-teal-500"
              style={{ animationDelay: "160ms", animationDuration: "1s" }}
            />
            <span
              className="h-2 w-2 animate-bounce rounded-full bg-emerald-400"
              style={{ animationDelay: "320ms", animationDuration: "1s" }}
            />
          </span>
          <span className="text-[11px] font-medium text-muted-foreground">
            {label}
          </span>
        </div>
      </div>
    </div>
  );
}