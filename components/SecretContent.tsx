"use client";

import { useMemo, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { SegmentedControl } from "@/components/SegmentedControl";
import {
  formatJson,
  jsonEntries,
  tokenizeJson,
  type JsonEntry,
  type JsonTokenType,
} from "@/lib/json-view";
import type { Translations } from "@/lib/i18n/translations";

const TOKEN_CLASSES: Record<JsonTokenType, string> = {
  key: "text-sky-300",
  string: "text-lime-300",
  number: "text-amber-300",
  keyword: "text-violet-300",
  punctuation: "text-muted",
  whitespace: "",
};

type View = "plain" | "json" | "entries";

export function SecretContent({
  secret,
  t,
}: {
  secret: string;
  t: Translations;
}) {
  const formatted = useMemo(() => formatJson(secret), [secret]);
  const entries = useMemo(() => jsonEntries(secret), [secret]);
  const [view, setView] = useState<View>("json");

  const options: { value: View; label: string }[] = [
    { value: "plain", label: t.view.formatPlainText },
    { value: "json", label: t.view.formatJson },
  ];
  if (entries) options.push({ value: "entries", label: t.view.formatKeyValue });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-medium">{t.view.secretTitle}</p>
        <div className="flex flex-wrap items-center gap-2">
          {formatted !== null && (
            <SegmentedControl
              value={view}
              onChange={setView}
              label={t.view.formatLabel}
              options={options}
            />
          )}
          {/* Always the original secret, never the re-indented view: what
              gets pasted has to be exactly what was sent. */}
          <CopyButton text={secret} t={t} />
        </div>
      </div>

      {formatted !== null && view === "json" ? (
        <>
          <JsonView formatted={formatted} />
          <p className="text-xs text-muted">{t.view.jsonHint}</p>
        </>
      ) : entries !== null && view === "entries" ? (
        <>
          <EntriesView entries={entries} t={t} />
          <p className="text-xs text-muted">{t.view.keyValueHint}</p>
        </>
      ) : (
        <pre className="whitespace-pre-wrap break-all rounded-xl border border-border bg-background p-3 text-sm">
          {secret}
        </pre>
      )}
    </div>
  );
}

function EntriesView({ entries, t }: { entries: JsonEntry[]; t: Translations }) {
  return (
    <dl className="divide-y divide-border rounded-xl border border-border bg-background">
      {entries.map((entry, index) => {
        const name = entry.path.join(" › ");
        return (
          <div key={index} className="flex items-center gap-3 p-3">
            <div className="min-w-0 flex-1 font-mono">
              <dt className="break-all text-xs text-muted">{name}</dt>
              <dd
                className={`mt-1 whitespace-pre-wrap break-all text-sm ${TOKEN_CLASSES[entry.type]}`}
              >
                {entry.value}
              </dd>
            </div>
            <CopyButton
              text={entry.value}
              t={t}
              ariaLabel={`${t.view.copyButton}: ${name}`}
            />
          </div>
        );
      })}
    </dl>
  );
}

function JsonView({ formatted }: { formatted: string }) {
  // Splitting on newlines is safe: JSON strings can't contain a raw one.
  const lines = formatted.split("\n");
  return (
    <pre className="rounded-xl border border-border bg-background p-3 text-sm">
      {lines.map((line, index) => (
        <div key={index} className="flex gap-3">
          <span
            aria-hidden="true"
            className="w-[3ch] shrink-0 select-none text-right text-muted"
          >
            {index + 1}
          </span>
          <code className="min-w-0 whitespace-pre-wrap break-all">
            {tokenizeJson(line).map((token, tokenIndex) => (
              <span key={tokenIndex} className={TOKEN_CLASSES[token.type]}>
                {token.text}
              </span>
            ))}
          </code>
        </div>
      ))}
    </pre>
  );
}
