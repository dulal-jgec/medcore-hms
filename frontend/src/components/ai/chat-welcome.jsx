"use client";

import { Sparkles } from "lucide-react";
import { MedNexaLogo } from "./mednexa-logo";

export const DEFAULT_SUGGESTIONS = [
  "What are the OPD timings?",
  "What are the hospital visiting hours?",
  "What is the OPD consultation fee?",
  "What documents are required for admission?",
  "Is the emergency department open 24/7?",
  "What is the refund policy?",
];

export function ChatWelcome({
  onSuggestionClick,
  suggestions = DEFAULT_SUGGESTIONS,
  hospitalName,
  compact = false,
}) {
  return (
    <div
      className={`flex flex-col items-center text-center ${
        compact ? "py-6" : "py-10 sm:py-14"
      }`}
    >
      <div className="relative">
        <div className="absolute inset-0 -z-10 rounded-full bg-emerald-400/25 blur-2xl" />
        <MedNexaLogo size={compact ? "lg" : "xl"} glow />
      </div>

      <h2
        className={`mt-4 font-bold tracking-tight text-slate-900 dark:text-white ${
          compact ? "text-lg" : "text-2xl sm:text-3xl"
        }`}
      >
        Hi there! 👋 I&apos;m <span className="text-emerald-600 dark:text-emerald-400">MedNexa</span>
      </h2>
      <p className="mt-2 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
        {hospitalName
          ? `Ask me anything about ${hospitalName}'s policies, timings, fees, or procedures.`
          : "I answer questions about your hospital's policies, timings, fees, and procedures using official hospital documents."}
      </p>

      <div className="mt-6 grid w-full max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
        {suggestions.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onSuggestionClick(q)}
            className="group flex items-center justify-between gap-2 rounded-xl border border-emerald-900/10 bg-white/90 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-500/40 hover:bg-emerald-50/70 hover:text-emerald-800 hover:shadow-sm dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:bg-emerald-950/30"
          >
            <span>{q}</span>
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-500 opacity-0 transition-opacity group-hover:opacity-100" />
          </button>
        ))}
      </div>

      <p className="mt-6 max-w-md text-[11px] text-muted-foreground">
        MedNexa provides hospital information only — not medical diagnosis or treatment advice.
      </p>
    </div>
  );
}