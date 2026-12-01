"use client";

import { Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Alert, Button, TextArea } from "@/components/ui/primitives";
import { CopyButton } from "@/components/workspace/result-actions";

export type ChatTurn = { role: "user" | "assistant"; content: string };

export function Chat({
  title,
  description,
  turns,
  streaming,
  pending,
  error,
  disabled,
  placeholder,
  submitLabel,
  onSubmit,
}: {
  title: string;
  description: string;
  turns: ChatTurn[];
  streaming: string;
  pending: boolean;
  error: string | null;
  disabled?: boolean;
  placeholder: string;
  submitLabel: string;
  onSubmit: (question: string) => void;
}) {
  const [question, setQuestion] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = question.trim();
    if (!value || pending || disabled) return;
    onSubmit(value);
    setQuestion("");
  }

  return (
    <section className="mt-6 border-t border-border pt-6">
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted">{description}</p>

      {(turns.length > 0 || streaming) && (
        <div className="mt-4 grid gap-3 border-l-2 border-primary/30 pl-4">
          {turns.map((turn, index) => (
            <article key={`${turn.role}-${index}`} className="grid gap-1.5">
              <div className="flex items-center justify-between gap-3">
                <p className="mono text-primary">{turn.role === "user" ? "You" : "Applaii"}</p>
                {turn.role === "assistant" ? (
                  <CopyButton text={turn.content} label="Copy answer" />
                ) : null}
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{turn.content}</p>
            </article>
          ))}
          {streaming ? (
            <article className="grid gap-1.5">
              <p className="mono text-primary">Applaii · streaming</p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{streaming}</p>
            </article>
          ) : null}
        </div>
      )}

      {error ? (
        <div className="mt-4">
          <Alert tone="error" title="The AI request did not complete">
            {error}
          </Alert>
        </div>
      ) : null}

      <form onSubmit={submit} className="mt-4 grid gap-3">
        <TextArea
          id={`chat-${title.replace(/\s+/g, "-").toLowerCase()}`}
          label="Your question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder={placeholder}
          rows={3}
          maxLength={1200}
          disabled={disabled || pending}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={disabled || pending || question.trim().length < 3}>
            <Send size={15} aria-hidden="true" />
            {pending ? "AI is answering…" : submitLabel}
          </Button>
          {disabled ? <p className="text-xs text-muted">Upload a CV to enable this tool.</p> : null}
        </div>
      </form>
    </section>
  );
}
