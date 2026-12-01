import { z } from "zod";

/** Server-side input contracts for the account-free AI tools. */

export const followUpSchema = z.object({
  documentId: z.uuid(),
  question: z.string().trim().min(3, "Ask a short question.").max(1200),
});

export const jobDescriptionSchema = z.object({
  documentId: z.uuid(),
  jobDescription: z
    .string()
    .trim()
    .min(40, "Paste at least a short job description.")
    .max(12_000, "Use a job description under 12,000 characters."),
});

export const coverLetterSchema = jobDescriptionSchema;

export const careerGuidanceSchema = z.object({
  background: z
    .string()
    .trim()
    .min(20, "Describe your background in a little more detail.")
    .max(12_000, "Use under 12,000 characters for your background."),
  goal: z.string().trim().min(3, "Add a goal or question.").max(1_200),
  question: z.string().trim().max(1_200).optional(),
});

export function parseList(value: string | undefined | null): string[] {
  if (!value) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of value.split(/[,\n;]/)) {
    const item = part.trim().replace(/^\s*[-•]\s*/, "");
    if (!item || item.length > 100) continue;
    const key = item.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}
