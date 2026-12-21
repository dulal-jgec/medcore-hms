"use client";

import { Send, Loader2 } from "lucide-react";

const MAX_LENGTH = 2000;

export function ChatInput({
  value,
  onChange,
  onSend,
  isLoading,
  disabled = false,
  placeholder = "Type a message...",
}) {
  const length = value?.length ?? 0;
  const isOverLimit = length > MAX_LENGTH;
  const isEmpty = !value?.trim();
  const canSend = !isEmpty && !isOverLimit && !isLoading && !disabled;

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) onSend();
    }
  }

  function handleChange(e) {
    onChange(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }

  return (
    <div className="shrink-0 border-t border-emerald-900/10 bg-white/80 px-3 py-3 backdrop-blur-md dark:border-white/10 dark:bg-slate-950/80 sm:px-4">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-end gap-2 rounded-2xl border border-emerald-900/10 bg-white px-3 py-2 shadow-md shadow-emerald-900/5 transition-shadow focus-within:border-emerald-500/50 focus-within:ring-2 focus-within:ring-emerald-500/20 dark:border-white/10 dark:bg-slate-900">
          <textarea
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            rows={1}
            disabled={isLoading || disabled}
            className="max-h-36 min-h-[36px] flex-1 resize-none border-0 bg-transparent py-1.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none disabled:opacity-60"
            aria-label="Chat message"
          />
          <button
            type="button"
            onClick={onSend}
            disabled={!canSend}
            className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm transition-all hover:brightness-105 active:scale-95 disabled:opacity-35 disabled:hover:brightness-100"
            aria-label="Send message"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-muted-foreground">
          <span className="hidden sm:inline">
            Enter to send · Shift+Enter new line
          </span>
          <span className="sm:hidden">Enter to send</span>
          <span className={isOverLimit ? "font-semibold text-destructive" : ""}>
            {length} / {MAX_LENGTH}
          </span>
        </div>
      </div>
    </div>
  );
}