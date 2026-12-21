"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Sparkles,
  Loader2,
  LogIn,
  ShieldAlert,
  Copy,
  Check,
  User,
  Send,
  FileText,
  ChevronDown,
  Lock,
  ExternalLink,
} from "lucide-react";

import { useAuthStore } from "@/store/auth-store";
import { askRagChat } from "@/services/ai.service";
import { cn } from "@/lib/utils";

const SUGGESTED_QUESTIONS = [
  "What are the OPD timings?",
  "What are the hospital visiting hours?",
  "What is the OPD consultation fee?",
  "What documents are required for admission?",
  "Is the emergency department open 24/7?",
  "What is the refund policy?",
];

const MAX_INPUT_LENGTH = 2000;

function generateConversationId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/* ══════════════════ MedNexa Logo ══════════════════ */

function MedNexaLogo({ size = "md" }) {
  const [hasError, setHasError] = useState(false);

  const sizeClass =
    {
      xs: "h-7 w-7",
      sm: "h-9 w-9",
      md: "h-10 w-10",
      lg: "h-16 w-16",
    }[size] || "h-10 w-10";

  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 shadow-md shadow-emerald-600/20 ring-2 ring-white dark:ring-slate-800",
        sizeClass
      )}
    >
      {hasError ? (
        <Sparkles
          className={cn("text-white", size === "lg" ? "h-7 w-7" : "h-4 w-4")}
        />
      ) : (
        <img
          src="/images/mednexa-logo.png"
          alt="MedNexa"
          className="h-full w-full object-contain p-0.5"
          onError={() => setHasError(true)}
        />
      )}
    </span>
  );
}

/* ══════════════════ Typing Indicator ══════════════════ */

function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-end gap-2.5"
    >
      <MedNexaLogo size="sm" />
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
          MedNexa is typing...
        </span>
      </div>
    </motion.div>
  );
}

/* ══════════════════ Message ══════════════════ */

function Message({ role, content, sources = [], isError = false }) {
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
      className={cn(
        "flex items-end gap-2.5",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {isUser ? (
        <span className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-200">
          <User className="h-4 w-4" />
        </span>
      ) : (
        <MedNexaLogo size="sm" />
      )}

      <div
        className={cn(
          "flex min-w-0 max-w-[86%] flex-col",
          isUser ? "items-end" : "items-start"
        )}
      >
        <div
          className={cn(
            "relative rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm",
            isUser
              ? "rounded-br-md bg-gradient-to-br from-emerald-600 to-teal-600 text-white"
              : isError
              ? "rounded-bl-md border border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300"
              : "rounded-bl-md border border-emerald-900/10 bg-white text-slate-800 dark:border-white/10 dark:bg-slate-900 dark:text-slate-100"
          )}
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
                    sourcesOpen ? "Hide source references" : "View source references"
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
                  {dedupedSources.map((source, idx) => {
                    const pdfUrl =
                      source?.pdfUrl ||
                      source?.fileUrl ||
                      source?.downloadUrl ||
                      null;

                    const cardInner = (
                      <>
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                          <FileText className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0 flex-1 text-left">
                          <p className="truncate text-[11px] font-semibold text-foreground">
                            {idx + 1}. {source.fileName || "Hospital Document"}
                          </p>
                          {source.pageNumber !== undefined &&
                            source.pageNumber !== null && (
                              <p className="text-[10px] text-muted-foreground">
                                Page {source.pageNumber}
                              </p>
                            )}
                        </div>
                        {pdfUrl && (
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        )}
                      </>
                    );

                    const cardClasses =
                      "inline-flex max-w-full items-center gap-2 rounded-xl border border-emerald-900/10 bg-white/95 px-2.5 py-1.5 shadow-xs transition-colors hover:border-emerald-500/40 hover:bg-emerald-50/60 dark:border-white/10 dark:bg-slate-900/80 dark:hover:bg-emerald-950/30";

                    return pdfUrl ? (
                      <a
                        key={`${source.documentId || "src"}-${
                          source.pageNumber || idx
                        }-${idx}`}
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cardClasses}
                        title="Open PDF source"
                      >
                        {cardInner}
                      </a>
                    ) : (
                      <div
                        key={`${source.documentId || "src"}-${
                          source.pageNumber || idx
                        }-${idx}`}
                        className={cardClasses}
                        title="Source document metadata"
                      >
                        {cardInner}
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

/* ══════════════════ Welcome Screen ══════════════════ */

function WelcomeScreen({ onSuggestionClick, hospitalName }) {
  return (
    <div className="flex flex-col items-center py-10 text-center sm:py-14">
      <div className="relative">
        <div className="absolute inset-0 -z-10 rounded-full bg-emerald-400/30 blur-2xl" />
        <MedNexaLogo size="lg" />
      </div>

      <h2 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
        Hi there! 👋 I&apos;m{" "}
        <span className="text-emerald-600 dark:text-emerald-400">MedNexa</span>
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {hospitalName
          ? `Ask me anything about ${hospitalName}'s policies, timings, fees, or procedures.`
          : "Ask me about your hospital's policies, timings, fees, or procedures. I answer using official hospital documents."}
      </p>

      <div className="mt-8 grid w-full max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onSuggestionClick(q)}
            className="group flex items-center justify-between gap-2 rounded-xl border border-emerald-900/10 bg-white/90 px-3.5 py-2.5 text-left text-sm font-medium text-slate-700 shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-500/40 hover:bg-emerald-50/70 hover:text-emerald-800 hover:shadow-sm dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:bg-emerald-950/30"
          >
            <span>{q}</span>
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-500 opacity-0 transition-opacity group-hover:opacity-100" />
          </button>
        ))}
      </div>

      <p className="mt-8 max-w-md text-xs text-muted-foreground">
        MedNexa provides hospital information only — not medical diagnosis or
        treatment advice.
      </p>
    </div>
  );
}

/* ══════════════════ Main Page ══════════════════ */

export default function AiChatPage() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const initialized = useAuthStore((s) => s.initialized);
  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState(() =>
    generateConversationId()
  );

  const loadingRef = useRef(false);
  const requestIdRef = useRef(0);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, isLoading]);

  async function submitQuestion(questionText) {
    const question = questionText.trim();
    if (!question || question.length > MAX_INPUT_LENGTH || loadingRef.current)
      return;
    if (!isAuthenticated) return;

    loadingRef.current = true;
    const requestId = ++requestIdRef.current;

    setMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, role: "user", content: question },
    ]);
    setInput("");
    setIsLoading(true);

    try {
      const data = await askRagChat({ question, conversationId });
      if (requestId !== requestIdRef.current) return;

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data?.answer || "No response received.",
          sources: Array.isArray(data?.sources) ? data.sources : [],
        },
      ]);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      setInput(question);
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content: err.message || "Something went wrong. Please try again.",
          isError: true,
        },
      ]);
    } finally {
      if (requestId === requestIdRef.current) {
        loadingRef.current = false;
        setIsLoading(false);
      }
    }
  }

  function handleNewChat() {
    requestIdRef.current++;
    loadingRef.current = false;
    setIsLoading(false);
    setMessages([]);
    setInput("");
    setConversationId(generateConversationId());
  }

  // Auth loading state
  if (!initialized) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        <p className="text-xs text-muted-foreground">Checking session...</p>
      </div>
    );
  }

  /* ══════════════ AUTH GATE — CLEAR NOTICE ══════════════ */
  if (!isAuthenticated) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-gradient-to-b from-emerald-50/70 to-background px-6 text-center dark:from-emerald-950/25 dark:to-background">
        <MedNexaLogo size="lg" />

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          <Lock className="h-3 w-3" />
          Authenticated Users Only
        </div>

        <h3 className="mt-3 text-base font-bold text-foreground">
          Sign in to chat with MedNexa
        </h3>

        <p className="mt-2 max-w-xs text-xs leading-relaxed text-muted-foreground">
          MedNexa is currently available{" "}
          <strong>only to authenticated hospital portal users</strong> (hospital
          staff &amp; patients). This keeps answers securely scoped to your own
          hospital&apos;s official documents.
        </p>

        <div className="mt-3 max-w-xs rounded-xl border border-emerald-900/10 bg-white/80 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground dark:border-white/10 dark:bg-slate-900/60">
          🌐 Public / general use without login is planned for a future update.
          For now, please sign in to your hospital account.
        </div>

        <Link
          href="/login?next=/portal/ai-chat"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:brightness-105"
        >
          <LogIn className="h-4 w-4" />
          Sign in to Hospital Portal
        </Link>

        <p className="mt-3 text-[11px] text-muted-foreground">
          Your hospital is determined automatically from your account.
        </p>
      </div>
    );
  }

  // Super admin blocked
  if (isSuperAdmin) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-destructive/20 bg-destructive/5 p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-destructive" />
          <h2 className="mt-4 text-base font-semibold text-destructive">
            Not available for Super Admin
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            MedNexa is scoped to hospital tenant accounts only.
          </p>
        </div>
      </div>
    );
  }

  const isEmptyConversation = messages.length === 0;
  const charCount = input.length;
  const isOverLimit = charCount > MAX_INPUT_LENGTH;
  const canSend = input.trim().length > 0 && !isOverLimit && !isLoading;

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) submitQuestion(input);
    }
  }

  function handleInputChange(e) {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-gradient-to-b from-emerald-50/70 via-teal-50/30 to-background dark:from-emerald-950/25 dark:via-background dark:to-background">
      {/* Header */}
      <div className="shrink-0 border-b border-emerald-900/10 bg-white/80 px-4 py-2.5 backdrop-blur-md dark:border-white/10 dark:bg-slate-950/70 sm:px-6">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <MedNexaLogo size="md" />
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm font-bold leading-tight text-foreground sm:text-base">
                  MedNexa AI
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Online
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground sm:text-xs">
                Hospital information · not medical advice
              </p>
            </div>
          </div>

          {!isEmptyConversation && (
            <button
              type="button"
              onClick={handleNewChat}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-900/10 bg-white px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50 dark:border-white/10 dark:bg-slate-900 dark:hover:bg-emerald-950/40"
            >
              <Plus className="h-3.5 w-3.5" />
              New chat
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6"
      >
        <div className="mx-auto max-w-3xl">
          {isEmptyConversation ? (
            <WelcomeScreen
              onSuggestionClick={submitQuestion}
              hospitalName={user?.hospitalName}
            />
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => (
                <Message
                  key={msg.id}
                  role={msg.role}
                  content={msg.content}
                  sources={msg.sources}
                  isError={msg.isError}
                />
              ))}
              {isLoading && <TypingIndicator />}
            </div>
          )}
        </div>
      </div>

      {/* Input */}
      <div className="shrink-0 border-t border-emerald-900/10 bg-white/80 px-3 py-3 backdrop-blur-md dark:border-white/10 dark:bg-slate-950/70 sm:px-6 sm:py-4">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-end gap-2 rounded-2xl border border-emerald-900/10 bg-white px-3 py-2 shadow-md shadow-emerald-900/5 transition-shadow focus-within:border-emerald-500/50 focus-within:ring-2 focus-within:ring-emerald-500/20 dark:border-white/10 dark:bg-slate-900">
            <textarea
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              rows={1}
              disabled={isLoading}
              className="max-h-36 min-h-[36px] flex-1 resize-none border-0 bg-transparent py-1.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none disabled:opacity-60"
              aria-label="Chat message"
            />
            <button
              type="button"
              onClick={() => submitQuestion(input)}
              disabled={!canSend}
              className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm transition-all hover:brightness-105 active:scale-95 disabled:opacity-35"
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
            <span
              className={isOverLimit ? "font-semibold text-destructive" : ""}
            >
              {charCount} / {MAX_INPUT_LENGTH}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}