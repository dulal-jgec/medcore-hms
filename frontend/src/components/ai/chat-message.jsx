"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Copy,
  Check,
  AlertCircle,
  User,
  ChevronDown,
  FileText,
} from "lucide-react";
import { SourceCard } from "./source-card";
import { MedNexaAvatar } from "./mednexa-logo";
import { cn } from "@/lib/utils";

export function ChatMessage({
  role,
  content,
  sources = [],
  isError = false,
  onRetry,
}) {
  const isUser = role === "user";
  const [copied, setCopied] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  }

  const dedupedSources = Array.isArray(sources)
    ? sources.filter((s, idx, arr) => {
        const key = `${s?.documentId || ""}-${s?.pageNumber || ""}-${
          s?.fileName || ""
        }`;
        return (
          arr.findIndex(
            (x) =>
              `${x?.documentId || ""}-${x?.pageNumber || ""}-${
                x?.fileName || ""
              }` === key
          ) === idx
        );
      })
    : [];

  const hasSources = !isUser && !isError && dedupedSources.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={`flex items-end gap-2.5 ${
        isUser ? "flex-row-reverse" : "flex-row"
      }`}
    >
      {/* Avatar */}
      {isUser ? (
        <span className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-200">
          <User className="h-4 w-4" />
        </span>
      ) : (
        <MedNexaAvatar size="sm" className="mb-0.5" />
      )}

      {/* Bubble column */}
      <div
        className={`flex min-w-0 max-w-[86%] flex-col ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        <div
          className={`relative rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
            isUser
              ? "rounded-br-md bg-gradient-to-br from-emerald-600 to-teal-600 text-white"
              : isError
              ? "rounded-bl-md border border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300"
              : "rounded-bl-md border border-emerald-900/10 bg-white text-slate-800 dark:border-white/10 dark:bg-slate-900 dark:text-slate-100"
          }`}
        >
          <p className="whitespace-pre-wrap break-words">{content}</p>

          {!isUser && !isError && content && (
            <div className="mt-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
                aria-label="Copy answer"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" /> Copy
                  </>
                )}
              </button>

              {/* Small citation dot — click to reveal sources */}
              {hasSources && (
                <button
                  type="button"
                  onClick={() => setSourcesOpen((v) => !v)}
                  aria-expanded={sourcesOpen}
                  title={
                    sourcesOpen ? "Hide sources" : "View source references"
                  }
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold transition-all",
                    sourcesOpen
                      ? "border-emerald-500/50 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "border-emerald-900/10 bg-white text-muted-foreground hover:border-emerald-500/40 hover:text-emerald-700 dark:border-white/10 dark:bg-slate-800 dark:hover:text-emerald-300"
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span>{dedupedSources.length}</span>
                  <ChevronDown
                    className={cn(
                      "h-3 w-3 transition-transform",
                      sourcesOpen && "rotate-180"
                    )}
                  />
                </button>
              )}

              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
                >
                  <AlertCircle className="h-3 w-3" /> Retry
                </button>
              )}
            </div>
          )}
        </div>

        {/* Expandable sources — hidden by default, opens on dot click */}
        <AnimatePresence initial={false}>
          {hasSources && sourcesOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -4 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0, y: -4 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="w-full overflow-hidden"
            >
              <div className="mt-2 rounded-xl border border-emerald-900/10 bg-emerald-50/40 p-2 dark:border-white/10 dark:bg-slate-900/40">
                <div className="mb-1.5 flex items-center gap-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <FileText className="h-3 w-3 text-emerald-600" />
                  Sources ({dedupedSources.length})
                </div>
                <div className="flex flex-col gap-1.5">
                  {dedupedSources.map((source, idx) => (
                    <SourceCard
                      key={`${source.documentId || "src"}-${
                        source.pageNumber || idx
                      }-${idx}`}
                      source={source}
                      index={idx}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}