"use client";

import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons";
import type { Translations } from "@/lib/i18n/translations";

type CopyStatus = "idle" | "copied" | "failed";

export function CopyButton({
  text,
  t,
  ariaLabel,
}: {
  text: string;
  t: Translations;
  ariaLabel?: string;
}) {
  const [status, setStatus] = useState<CopyStatus>("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  // Only reports success once the write resolves — a false "Copied" on a
  // burned link loses the secret.
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  };

  const label = {
    idle: t.view.copyButton,
    copied: t.view.copiedButton,
    failed: t.view.copyFailedButton,
  }[status];

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={status === "idle" ? ariaLabel : undefined}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-sm font-medium hover:border-muted"
    >
      {status === "copied" ? (
        <CheckIcon className="h-4 w-4" />
      ) : (
        <CopyIcon className="h-4 w-4" />
      )}
      <span aria-live="polite">{label}</span>
    </button>
  );
}
