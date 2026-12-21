"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Maximize2,
  Sparkles,
  ArrowRight,
  Lock,
} from "lucide-react";

import { useAuthStore } from "@/store/auth-store";
import { MedNexaChatView } from "./mednexa-chat-view";
import { MedNexaLogo } from "./mednexa-logo";

const NUDGE_AUTHENTICATED = [
  "Hi! I'm MedNexa 👋 Ask me about OPD timings, fees, or hospital policies.",
  "Need help finding hospital information? I can answer from official documents!",
  "Have a question about visiting hours or admission? Just ask me!",
];

const NUDGE_PUBLIC = [
  "Hi! I'm MedNexa 👋 Sign in to your hospital portal to ask about OPD timings, fees & policies.",
  "MedNexa answers from your hospital's official documents — sign in to get started.",
  "Hospital staff & patients: sign in to chat with MedNexa AI.",
];

export function MedNexaFloatingWidget() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [open, setOpen] = useState(false);
  const [nudgeVisible, setNudgeVisible] = useState(false);
  const [nudgeIndex, setNudgeIndex] = useState(0);
  const dismissedRef = useRef(false);
  const newChatRef = useRef(null);

  const nudgeMessages = isAuthenticated ? NUDGE_AUTHENTICATED : NUDGE_PUBLIC;

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem("mednexa_nudge_dismissed") === "1") return;
    const t = setTimeout(() => setNudgeVisible(true), 2800);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (open || dismissedRef.current) return;
    const interval = setInterval(() => {
      if (typeof window === "undefined") return;
      if (sessionStorage.getItem("mednexa_nudge_dismissed") === "1") return;
      if (open) return;
      setNudgeIndex((i) => (i + 1) % nudgeMessages.length);
      setNudgeVisible(true);
    }, 45000);
    return () => clearInterval(interval);
  }, [open, nudgeMessages.length]);

  useEffect(() => {
    if (!open) return;
    const isMobile =
      typeof window !== "undefined" && window.innerWidth < 640;
    if (!isMobile) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  function openWidget() {
    setNudgeVisible(false);
    setOpen(true);
  }

  function closeWidget() {
    setOpen(false);
  }

  function dismissNudge(e) {
    e?.stopPropagation();
    dismissedRef.current = true;
    setNudgeVisible(false);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("mednexa_nudge_dismissed", "1");
    }
  }

  return (
    <>
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeWidget}
              className="fixed inset-0 z-[90] bg-slate-950/40 backdrop-blur-[2px] sm:hidden"
            />

            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.97 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="fixed inset-0 z-[100] flex flex-col overflow-hidden bg-background sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[660px] sm:max-h-[calc(100vh-48px)] sm:w-[420px] sm:rounded-3xl sm:border sm:border-emerald-900/15 sm:shadow-2xl sm:shadow-emerald-950/20 dark:sm:border-white/10"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-emerald-900/10 bg-white/90 px-3 py-2 backdrop-blur dark:border-white/10 dark:bg-slate-950/90">
                <div className="flex items-center gap-2">
                  <MedNexaLogo size="xs" />
                  <span className="text-xs font-bold text-foreground">
                    MedNexa Assistant
                  </span>
                  {!isAuthenticated && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                      <Lock className="h-2.5 w-2.5" />
                      Sign in
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {isAuthenticated && (
                    <Link
                      href="/portal/ai-chat"
                      onClick={closeWidget}
                      className="hidden h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-emerald-50 hover:text-emerald-700 sm:flex dark:hover:bg-emerald-950/40"
                      title="Open full chat page"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={closeWidget}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-slate-100 hover:text-foreground dark:hover:bg-slate-800"
                    aria-label="Close chat"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1">
                <MedNexaChatView compact showHeader={false} />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!open && nudgeVisible && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="fixed bottom-[88px] right-4 z-[80] w-[calc(100vw-32px)] max-w-[300px] sm:bottom-[96px] sm:right-6 sm:w-[290px]"
          >
            <div
              onClick={openWidget}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openWidget();
                }
              }}
              className="relative cursor-pointer rounded-2xl border border-emerald-500/25 bg-white/95 p-3.5 shadow-xl shadow-emerald-950/10 backdrop-blur transition-all hover:-translate-y-0.5 hover:border-emerald-500/50 dark:bg-slate-900/95"
            >
              <button
                type="button"
                onClick={dismissNudge}
                className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-slate-100 hover:text-foreground dark:hover:bg-slate-800"
                aria-label="Dismiss"
              >
                <X className="h-3.5 w-3.5" />
              </button>

              <div className="flex items-start gap-2.5 pr-4">
                <MedNexaLogo size="sm" glow />
                <div>
                  <p className="text-xs font-bold text-foreground">
                    MedNexa Assistant
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    {nudgeMessages[nudgeIndex]}
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {isAuthenticated ? "Chat now" : "Sign in to chat"}
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={openWidget}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-5 right-5 z-[85] flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xl shadow-emerald-600/30 sm:bottom-6 sm:right-6"
        aria-label="Open MedNexa chat"
      >
        <span className="absolute -inset-1 -z-10 animate-pulse rounded-2xl bg-emerald-400/25 blur-md" />
        <MedNexaLogo size="sm" className="rounded-xl border-0 bg-white" />
        <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-400 ring-2 ring-white dark:ring-slate-950">
          <Sparkles className="h-2 w-2 text-white" />
        </span>
      </motion.button>
    </>
  );
}