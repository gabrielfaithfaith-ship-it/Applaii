import { Badge } from "@/components/ui/primitives";
import { CopyButton, DownloadButton } from "@/components/workspace/result-actions";
import {
  cvAnalysisToText,
  cvSectionLabels,
  cvSectionToText,
  type CvSectionKey,
} from "@/lib/result-text";
import type { CvAnalysis, Finding, Recommendation } from "@/lib/anonymous/types";
import { NO_EVIDENCE_SENTENCE } from "@/lib/ai/grounding";

const sectionOrder: CvSectionKey[] = [
  "strengths",
  "weaknesses",
  "missingInformation",
  "vagueDescriptions",
  "formatting",
  "ats",
  "recommendations",
];

const toneFor: Partial<Record<CvSectionKey, "success" | "warning" | "accent">> = {
  strengths: "success",
  weaknesses: "warning",
  missingInformation: "warning",
  vagueDescriptions: "warning",
  formatting: "accent",
  ats: "accent",
};

export function CvResult({ analysis }: { analysis: CvAnalysis }) {
  const fullText = cvAnalysisToText(analysis);
  return (
    <div className="mt-6 border-t border-border pt-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-medium">Your CV analysis</h3>
          <p className="mt-1 text-sm text-muted">
            Sections that quote your CV use its exact wording. Missing information and
            recommendations are advice, not quotes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={fullText} label="Copy full analysis" />
          <DownloadButton text={fullText} filename="applaii-cv-analysis.txt" />
        </div>
      </div>

      <div className="mt-5 border-l-4 border-primary bg-primary-soft/60 p-4">
        <p className="mono text-primary">Summary</p>
        <p className="mt-2 text-sm leading-relaxed">{analysis.summary}</p>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {sectionOrder.map((key) => (
          <section key={key} className="border-t border-border pt-4">
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-sm font-semibold">{cvSectionLabels[key]}</h4>
              <CopyButton text={cvSectionToText(analysis, key)} label="Copy section" />
            </div>
            {key === "recommendations" ? (
              <RecommendationList items={analysis.recommendations} />
            ) : (
              <FindingList items={analysis[key]} tone={toneFor[key]} />
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

function FindingList({
  items,
  tone,
}: {
  items: Finding[];
  tone?: "success" | "warning" | "accent";
}) {
  if (!items.length) return <p className="mt-3 text-sm text-muted">No findings in this section.</p>;
  return (
    <ol className="mt-3 grid gap-4">
      {items.map((item, index) => (
        <li key={`${item.title}-${index}`} className="grid gap-1.5">
          <div className="flex items-start gap-2">
            <span className="mono data-num text-primary">{String(index + 1).padStart(2, "0")}</span>
            <p className="text-sm font-medium">{item.title}</p>
            {tone ? (
              <Badge tone={tone} className="ml-auto shrink-0">
                {tone === "success" ? "Strength" : tone === "warning" ? "Review" : "Check"}
              </Badge>
            ) : null}
          </div>
          <p className="pl-7 text-sm leading-relaxed text-muted">{item.explanation}</p>
          {item.evidence !== NO_EVIDENCE_SENTENCE ? (
            <p className="pl-7 text-xs leading-relaxed text-muted">
              Evidence: <span className="text-foreground">“{item.evidence}”</span>
            </p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function RecommendationList({ items }: { items: Recommendation[] }) {
  if (!items.length) return <p className="mt-3 text-sm text-muted">No recommendations in this section.</p>;
  return (
    <ol className="mt-3 grid gap-4">
      {items.map((item, index) => (
        <li key={`${item.title}-${index}`} className="grid gap-1.5">
          <div className="flex items-start gap-2">
            <span className="mono data-num text-primary">{String(index + 1).padStart(2, "0")}</span>
            <p className="text-sm font-medium">{item.title}</p>
            <Badge
              tone={item.priority === "high" ? "error" : item.priority === "medium" ? "warning" : "neutral"}
              className="ml-auto shrink-0"
            >
              {item.priority}
            </Badge>
          </div>
          <p className="pl-7 text-sm leading-relaxed text-muted">{item.action}</p>
          {item.evidence !== NO_EVIDENCE_SENTENCE ? (
            <p className="pl-7 text-xs leading-relaxed text-muted">
              Based on: <span className="text-foreground">“{item.evidence}”</span>
            </p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
