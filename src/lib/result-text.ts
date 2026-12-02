import type { CvAnalysis, Finding, JdAnalysis, JdFinding, Recommendation } from "@/lib/anonymous/types";
import { NO_EVIDENCE_SENTENCE } from "@/lib/ai/grounding";

const quoted = (label: string, evidence: string) =>
  evidence === NO_EVIDENCE_SENTENCE ? "" : `\n${label}: "${evidence}"`;

const findingLines = (items: Finding[]) =>
  items.length
    ? items.map(
        (item, index) =>
          `${index + 1}. ${item.title}\n${item.explanation}${quoted("Evidence", item.evidence)}`,
      )
    : ["No findings in this section."];

const recommendationLines = (items: Recommendation[]) =>
  items.length
    ? items.map(
        (item, index) =>
          `${index + 1}. ${item.title} (${item.priority} priority)\n${item.action}${quoted("Based on", item.evidence)}`,
      )
    : ["No recommendations in this section."];

export const cvSectionLabels = {
  strengths: "Strengths",
  weaknesses: "Weaknesses",
  missingInformation: "Missing information",
  vagueDescriptions: "Vague descriptions",
  formatting: "Formatting concerns",
  ats: "ATS concerns",
  recommendations: "Prioritised recommendations",
} as const;

export type CvSectionKey = keyof typeof cvSectionLabels;

export function cvSectionToText(analysis: CvAnalysis, section: CvSectionKey) {
  const heading = cvSectionLabels[section];
  if (section === "recommendations") {
    return [`${heading}`, ...recommendationLines(analysis.recommendations)].join("\n");
  }
  return [`${heading}`, ...findingLines(analysis[section])].join("\n");
}

export function cvAnalysisToText(analysis: CvAnalysis) {
  return [
    "APPLAII CV ANALYSIS",
    "",
    analysis.summary,
    "",
    ...(Object.keys(cvSectionLabels) as CvSectionKey[]).flatMap((section) => [
      cvSectionToText(analysis, section),
      "",
    ]),
  ]
    .join("\n")
    .trim();
}

export const jdGroupLabels = {
  matchingQualifications: "Matching qualifications",
  missingRequirements: "Missing requirements",
  skillGaps: "Skill gaps",
} as const;

export type JdGroupKey = keyof typeof jdGroupLabels;

export function jdGroupToText(analysis: JdAnalysis, group: JdGroupKey) {
  const lines = analysis[group].map((item: JdFinding, index) => {
    const status = item.status.replace(/_/g, " ");
    return `${index + 1}. ${item.requirement} [${status}]\n${item.explanation}\nCV evidence: "${item.cvEvidence}"`;
  });
  return [`${jdGroupLabels[group]}`, ...(lines.length ? lines : ["No findings in this section."])].join(
    "\n",
  );
}

export function jdAnalysisToText(analysis: JdAnalysis) {
  return [
    "APPLAII JOB DESCRIPTION ANALYSIS",
    "",
    analysis.summary,
    "",
    ...(Object.keys(jdGroupLabels) as JdGroupKey[]).flatMap((group) => [
      jdGroupToText(analysis, group),
      "",
    ]),
  ]
    .join("\n")
    .trim();
}

export function coverLetterToText(letter: string) {
  return letter.trim();
}
