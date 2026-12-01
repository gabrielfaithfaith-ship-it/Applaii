import { describe, expect, it } from "vitest";
import {
  careerGuidanceSchema,
  followUpSchema,
  jobDescriptionSchema,
  parseList,
} from "@/lib/validation";

const jd = "Coordinate delivery across product and operations. Use SQL to report on delivery metrics.".repeat(2);

describe("anonymous tool input validation", () => {
  it("requires a session document UUID and a real question", () => {
    expect(
      followUpSchema.safeParse({ documentId: "not-a-uuid", question: "Why?" }).success,
    ).toBe(false);
    expect(
      followUpSchema.safeParse({
        documentId: "2b8c2f7e-6a03-4c9f-8f2b-9b6f3a1d5c77",
        question: "Which weakness should I address first?",
      }).success,
    ).toBe(true);
  });

  it("rejects an empty or oversized job description", () => {
    expect(jobDescriptionSchema.safeParse({ documentId: "2b8c2f7e-6a03-4c9f-8f2b-9b6f3a1d5c77", jobDescription: "short" }).success).toBe(false);
    expect(
      jobDescriptionSchema.safeParse({
        documentId: "2b8c2f7e-6a03-4c9f-8f2b-9b6f3a1d5c77",
        jobDescription: "x".repeat(12_001),
      }).success,
    ).toBe(false);
    expect(
      jobDescriptionSchema.safeParse({ documentId: "2b8c2f7e-6a03-4c9f-8f2b-9b6f3a1d5c77", jobDescription: jd }).success,
    ).toBe(true);
  });

  it("accepts career context with an optional follow-up question", () => {
    const base = { background: "I coordinate delivery projects and use SQL reports.", goal: "Move into product operations." };
    expect(careerGuidanceSchema.safeParse(base).success).toBe(true);
    expect(careerGuidanceSchema.safeParse({ ...base, question: "What should I learn first?" }).success).toBe(true);
  });

  it("de-duplicates a free-text skill list", () => {
    expect(parseList("SQL, sql; Project coordination\nSQL")).toEqual([
      "SQL",
      "Project coordination",
    ]);
  });
});
