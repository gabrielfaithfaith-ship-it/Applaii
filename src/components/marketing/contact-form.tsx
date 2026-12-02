"use client";

import { Mail } from "lucide-react";
import { useState } from "react";
import { Alert, Button, Field, Select, TextArea } from "@/components/ui/primitives";
import { siteConfig } from "@/lib/site";

const topics = [
  "General question",
  "Bespoke support",
  "Implementation help",
  "Privacy request",
];

export function ContactForm({ defaultTopic = "General question" }: { defaultTopic?: string }) {
  const [mailto, setMailto] = useState<string | null>(null);
  const contactEmail = siteConfig.brand.email;

  if (!contactEmail) {
    return (
      <Alert tone="info" title="Direct contact is unavailable">
        No message can be sent from this page at present. The free tools remain open without an
        account.
      </Alert>
    );
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const topic = String(data.get("topic") ?? "General question");
    const message = String(data.get("message") ?? "").trim();
    const subject = `${topic} — ${siteConfig.brand.name}`;
    const body = `Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\n${message}`;
    setMailto(`mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
  }

  return (
    <form onSubmit={onSubmit} className="surface grid gap-5 p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="name" name="name" label="Your name" autoComplete="name" required />
        <Field
          id="email"
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          required
        />
      </div>
      <Select
        id="topic"
        name="topic"
        label="Topic"
        defaultValue={topics.includes(defaultTopic) ? defaultTopic : topics[0]}
      >
        {topics.map((topic) => (
          <option key={topic}>{topic}</option>
        ))}
      </Select>
      <TextArea id="message" name="message" label="Message" rows={6} required />
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit">Prepare email</Button>
        <span className="text-xs text-muted">Opens your email app. Nothing is sent from this site.</span>
      </div>
      {mailto ? (
        <p className="border-t border-border pt-5 text-sm">
          Your message is ready.{" "}
          <a
            href={mailto}
            className="inline-flex items-center gap-1.5 font-medium text-primary underline underline-offset-4"
          >
            <Mail size={15} aria-hidden="true" />
            Open email app
          </a>
        </p>
      ) : null}
    </form>
  );
}
