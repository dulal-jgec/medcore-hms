"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Plus, ShieldAlert, LogIn, Loader2, Lock } from "lucide-react";

import { useAuthStore } from "@/store/auth-store";
import { askRagChat } from "@/services/ai.service";
import { ChatMessage } from "./chat-message";
import { ChatInput } from "./chat-input";
import { ChatWelcome } from "./chat-welcome";
import { TypingIndicator } from "./typing-indicator";
import { MedNexaLogo } from "./mednexa-logo";

function generateConversationId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function MedNexaChatView({
  compact = false,
  showHeader = true,
  onNewChatRef,
  className = "",
}) {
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
    if (!question || question.length > 2000 || loadingRef.current) return;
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

  useEffect(() => {
    if (onNewChatRef) onNewChatRef.current = handleNewChat;
  }, [onNewChatRef]);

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
      <div className="flex h-full flex-col items-center justify-center bg-gradient-to-b from-emerald-50/70 to-background px-6 text-center dark:from-emerald-950/20 dark:to-background">
        <MedNexaLogo size="lg" glow />

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          <Lock className="h-3 w-3" />
          Authenticated Users Only
        </div>

        <h3 className="mt-3 text-base font-bold text-foreground">
          Sign in to chat with MedNexa
        </h3>

        <p className="mt-2 max-w-xs text-xs leading-relaxed text-muted-foreground">
          MedNexa is currently available <strong>only to authenticated hospital
          portal users</strong> (hospital staff &amp; patients). This keeps
          answers securely scoped to your own hospital&apos;s official
          documents.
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

  if (isSuperAdmin) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <ShieldAlert className="h-10 w-10 text-destructive" />
        <h3 className="mt-3 text-sm font-semibold text-foreground">
          Not available for Super Admin
        </h3>
        <p className="mt-1.5 max-w-xs text-xs text-muted-foreground">
          MedNexa is scoped to hospital tenant accounts only.
        </p>
      </div>
    );
  }

  const isEmptyConversation = messages.length === 0;

  return (
    <div
      className={`flex h-full min-h-0 flex-col overflow-hidden bg-gradient-to-b from-emerald-50/70 via-teal-50/30 to-background dark:from-emerald-950/25 dark:via-background dark:to-background ${className}`}
    >
      {showHeader && (
        <div className="shrink-0 border-b border-emerald-900/10 bg-white/80 px-4 py-2.5 backdrop-blur-md dark:border-white/10 dark:bg-slate-950/70">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <MedNexaLogo size="md" />
              <div>
                <div className="flex items-center gap-1.5">
                  <h1 className="text-sm font-bold leading-tight text-foreground">
                    MedNexa AI
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Online
                  </span>
                </div>
                <p className="text-[10px] text-muted-foreground">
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
      )}

      <div
        ref={scrollRef}
        className={`min-h-0 flex-1 overflow-y-auto ${
          compact ? "px-3 py-4" : "px-4 py-6 sm:px-6"
        }`}
      >
        <div className="mx-auto max-w-3xl">
          {isEmptyConversation ? (
            <ChatWelcome
              compact={compact}
              hospitalName={user?.hospitalName}
              onSuggestionClick={submitQuestion}
            />
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => (
                <ChatMessage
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

      <ChatInput
        value={input}
        onChange={setInput}
        onSend={() => submitQuestion(input)}
        isLoading={isLoading}
        placeholder="Type a message..."
      />
    </div>
  );
}