"use client";

import { FileText, ExternalLink } from "lucide-react";

export function SourceCard({ source, index }) {
  const fileName = source?.fileName || "Hospital Document";
  const pageNumber = source?.pageNumber;
  // Future-proof: if backend later adds a PDF URL/preview link, use it.
  const pdfUrl =
    source?.pdfUrl || source?.fileUrl || source?.downloadUrl || null;

  const inner = (
    <>
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
        <FileText className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1 text-left">
        <p className="truncate text-[11px] font-semibold text-foreground">
          {typeof index === "number" ? `${index + 1}. ` : ""}
          {fileName}
        </p>
        {pageNumber !== undefined && pageNumber !== null && (
          <p className="text-[10px] text-muted-foreground">
            Page {pageNumber}
          </p>
        )}
      </div>
      {pdfUrl && (
        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
      )}
    </>
  );

  const baseClasses =
    "inline-flex max-w-full items-center gap-2 rounded-xl border border-emerald-900/10 bg-white/95 px-2.5 py-1.5 shadow-xs transition-colors hover:border-emerald-500/40 hover:bg-emerald-50/60 dark:border-white/10 dark:bg-slate-900/80 dark:hover:bg-emerald-950/30";

  if (pdfUrl) {
    return (
      <a
        href={pdfUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={baseClasses}
        title="Open PDF source"
      >
        {inner}
      </a>
    );
  }

  return (
    <div className={baseClasses} title="Source document metadata">
      {inner}
    </div>
  );
}