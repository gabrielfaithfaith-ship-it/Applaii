/** Shared types for temporary, account-free Applaii sessions. */

export const SESSION_TTL_SECONDS = 6 * 60 * 60;

export const ANON_LIMITS = {
  cv_analysis: 1,
  follow_up: 12,
  jd_analysis: 3,
  cover_letter: 2,
  career_guidance: 5,
} as const;

export type ToolId = keyof typeof ANON_LIMITS;
export type AnalysisTool = "cv_analysis" | "jd_analysis" | "cover_letter" | "career_guidance";
export type ChatTool = "follow_up" | "career_guidance";

export type Finding = {
  title: string;
  explanation: string;
  evidence: string;
};

export type Recommendation = {
  title: string;
  action: string;
  evidence: string;
  priority: "high" | "medium" | "low";
};

export type CvAnalysis = {
  summary: string;
  strengths: Finding[];
  weaknesses: Finding[];
  missingInformation: Finding[];
  vagueDescriptions: Finding[];
  formatting: Finding[];
  ats: Finding[];
  recommendations: Recommendation[];
};

export type JdFinding = {
  requirement: string;
  status: "demonstrated" | "partial" | "not_evidenced";
  explanation: string;
  cvEvidence: string;
};

export type JdAnalysis = {
  summary: string;
  matchingQualifications: JdFinding[];
  missingRequirements: JdFinding[];
  skillGaps: JdFinding[];
};

export type CoverLetterResult = {
  letter: string;
  grounding: Array<{ claim: string; evidence: string }>;
};

export type AnalysisResult = CvAnalysis | JdAnalysis | CoverLetterResult | { text: string };

export type StoredDocument = {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  storageName: string;
  createdAt: string;
  expiresAt: string;
  text: string;
};

export type StoredAnalysis = {
  id: string;
  tool: AnalysisTool;
  result: AnalysisResult;
  model: string | null;
  promptVersion: string | null;
  createdAt: string;
};

export type StoredMessage = {
  id: string;
  role: "user" | "assistant";
  tool: ChatTool;
  content: string;
  createdAt: string;
};

export type UsageEvent = {
  tool: ToolId;
  requestId: string;
  createdAt: string;
};

export type AnonymousState = {
  id: string;
  tokenHash: string;
  createdAt: string;
  expiresAt: string;
  lastSeenAt: string;
  documents: StoredDocument[];
  analyses: StoredAnalysis[];
  messages: StoredMessage[];
  usage: UsageEvent[];
};

export type Remaining = Record<ToolId, number>;

export function remainingFor(state: AnonymousState): Remaining {
  const used = {} as Record<ToolId, number>;
  for (const tool of Object.keys(ANON_LIMITS) as ToolId[]) used[tool] = 0;
  for (const event of state.usage) {
    if (event.tool in used) used[event.tool] += 1;
  }
  const result = {} as Remaining;
  for (const tool of Object.keys(ANON_LIMITS) as ToolId[]) {
    result[tool] = Math.max(ANON_LIMITS[tool] - used[tool], 0);
  }
  return result;
}
