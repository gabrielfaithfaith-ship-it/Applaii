import { z } from "zod";

const findingSchema = z.object({
  title: z.string().trim().min(3),
  explanation: z.string().trim().min(12),
  evidence: z.string().trim().min(1),
});

const recommendationSchema = z.object({
  title: z.string().trim().min(3),
  action: z.string().trim().min(12),
  evidence: z.string().trim().min(1),
  priority: z.enum(["high", "medium", "low"]),
});

export const cvAnalysisSchema = z.object({
  summary: z.string().trim().min(20),
  strengths: z.array(findingSchema),
  weaknesses: z.array(findingSchema),
  missingInformation: z.array(findingSchema),
  vagueDescriptions: z.array(findingSchema),
  formatting: z.array(findingSchema),
  ats: z.array(findingSchema),
  recommendations: z.array(recommendationSchema),
});

const jdFindingSchema = z.object({
  requirement: z.string().trim().min(3),
  status: z.enum(["demonstrated", "partial", "not_evidenced"]),
  explanation: z.string().trim().min(12),
  cvEvidence: z.string().trim().min(1),
});

export const jdAnalysisSchema = z.object({
  summary: z.string().trim().min(20),
  matchingQualifications: z.array(jdFindingSchema),
  missingRequirements: z.array(jdFindingSchema),
  skillGaps: z.array(jdFindingSchema),
});

export const coverLetterSchema = z.object({
  letter: z.string().trim().min(120),
  grounding: z
    .array(
      z.object({
        claim: z.string().trim().min(3),
        evidence: z.string().trim().min(3),
      }),
    )
    .min(1, "Add evidence for the claims in the letter."),
});

export type CvAnalysisPayload = z.infer<typeof cvAnalysisSchema>;
export type JdAnalysisPayload = z.infer<typeof jdAnalysisSchema>;
export type CoverLetterPayload = z.infer<typeof coverLetterSchema>;

type JsonSchema = Record<string, unknown>;

const findingJson: JsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string" },
    explanation: { type: "string" },
    evidence: { type: "string" },
  },
  required: ["title", "explanation", "evidence"],
};

const findingList = { type: "array", items: findingJson } as const;

export const cvAnalysisJsonSchema: JsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    summary: { type: "string" },
    strengths: findingList,
    weaknesses: findingList,
    missingInformation: findingList,
    vagueDescriptions: findingList,
    formatting: findingList,
    ats: findingList,
    recommendations: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          action: { type: "string" },
          evidence: { type: "string" },
          priority: { type: "string", enum: ["high", "medium", "low"] },
        },
        required: ["title", "action", "evidence", "priority"],
      },
    },
  },
  required: [
    "summary",
    "strengths",
    "weaknesses",
    "missingInformation",
    "vagueDescriptions",
    "formatting",
    "ats",
    "recommendations",
  ],
};

const jdFindingJson: JsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    requirement: { type: "string" },
    status: { type: "string", enum: ["demonstrated", "partial", "not_evidenced"] },
    explanation: { type: "string" },
    cvEvidence: { type: "string" },
  },
  required: ["requirement", "status", "explanation", "cvEvidence"],
};

const jdFindingList = { type: "array", items: jdFindingJson } as const;

export const jdAnalysisJsonSchema: JsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    summary: { type: "string" },
    matchingQualifications: jdFindingList,
    missingRequirements: jdFindingList,
    skillGaps: jdFindingList,
  },
  required: ["summary", "matchingQualifications", "missingRequirements", "skillGaps"],
};

export const coverLetterJsonSchema: JsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    letter: { type: "string" },
    grounding: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          claim: { type: "string" },
          evidence: { type: "string" },
        },
        required: ["claim", "evidence"],
      },
    },
  },
  required: ["letter", "grounding"],
};
