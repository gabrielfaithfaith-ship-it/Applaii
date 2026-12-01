"use client";

import { Check, Copy, Download, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/primitives";

function fallbackCopy(text: string) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  return copied;
}

export function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
  disabled,
  variant = "secondary",
}: {
  text: string;
  label?: string;
  copiedLabel?: string;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "quiet";
}) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  async function copy() {
    let success = false;
    try {
      await navigator.clipboard.writeText(text);
      success = true;
    } catch {
      success = fallbackCopy(text);
    }
    setState(success ? "copied" : "error");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2200);
  }

  const Icon = state === "copied" ? Check : state === "error" ? TriangleAlert : Copy;
  const textLabel = state === "copied" ? copiedLabel : state === "error" ? "Copy failed" : label;

  return (
    <Button
      variant={variant}
      onClick={copy}
      disabled={disabled || !text}
      aria-label={textLabel}
      className="px-3 py-1.5 text-xs"
    >
      <Icon size={14} aria-hidden="true" />
      <span aria-live="polite">{textLabel}</span>
    </Button>
  );
}

export function DownloadButton({
  text,
  filename,
  label = "Download",
  disabled,
}: {
  text: string;
  filename: string;
  label?: string;
  disabled?: boolean;
}) {
  function download() {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <Button
      variant="quiet"
      onClick={download}
      disabled={disabled || !text}
      className="px-3 py-1.5 text-xs"
    >
      <Download size={14} aria-hidden="true" />
      {label}
    </Button>
  );
}
