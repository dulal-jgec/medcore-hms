"use client";

import Image from "next/image";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function MedNexaLogo({ size = "md", className = "", glow = false }) {
  const sizeMap = {
    xs: "h-6 w-6",
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-14 w-14",
    xl: "h-20 w-20",
  };

  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white ring-1 ring-emerald-500/20",
        glow && "shadow-lg shadow-emerald-500/20",
        sizeMap[size] || sizeMap.md,
        className
      )}
    >
      <Image
        src="/images/mednexa-logo.png"
        alt="MedNexa AI Assistant"
        fill
        sizes="80px"
        className="object-contain p-0.5"
      />
      {/* Fallback icon if image fails is handled by next/image onError if needed,
          but we keep a subtle gradient behind so broken image isn't ugly */}
      <span className="sr-only">MedNexa</span>
    </span>
  );
}

export function MedNexaAvatar({ size = "sm", className = "" }) {
  const sizeMap = {
    xs: "h-7 w-7",
    sm: "h-9 w-9",
    md: "h-10 w-10",
  };
  return (
    <MedNexaLogo
      size={size === "xs" ? "xs" : size === "sm" ? "sm" : "md"}
      className={cn(
        "rounded-full border-2 border-white shadow-md shadow-emerald-600/15 dark:border-slate-800",
        sizeMap[size] || sizeMap.sm,
        className
      )}
    />
  );
}