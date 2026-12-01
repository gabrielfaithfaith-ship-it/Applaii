import { Badge } from "@/components/ui/primitives";
import { CopyButton, DownloadButton } from "@/components/workspace/result-actions";
import { jdAnalysisToText, jdGroupLabels, jdGroupToText, type JdGroupKey } from "@/lib/result-text";
import type { JdAnalysis, JdFinding } from "@/lib/anonymous/types";

const groups: JdGroupKey[] = ["matchingQualifications", "missingRequirements", "skillGaps"];

const statusTone: Record<JdFinding["status"], "success" | "warning" | "neutral"> = {
  demonstrated: "success",
  partial: "warning",
  not_evidenced: "neutral",
};

export function JdResult({ analysis }: { analysis: JdAnalysis }) {
  const fullText = jdAnalysisToText(analysis);
  return (
    <div className="mt-6 border-t border-border pt-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-medium">Job description comparison</h3>
          <p className="mt-1 text-sm text-muted">
            Requirements are quoted from the job description. CV evidence is quoted from your CV.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={fullText} label="Copy analysis" />
          <DownloadButton text={fullText} filename="applaii-job-analysis.txt" />
        </div>
      </div>

      <div className="mt-5 border-l-4 border-success bg-success/5 p-4">
        <p className="mono text-success">Comparison summary</p>
        <p className="mt-2 text-sm leading-relaxed">{analysis.summary}</p>
      </div>

      <div className="mt-6 grid gap-6">
        {groups.map((group) => (
          <section key={group} className="border-t border-border pt-4">
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-sm font-semibold">{jdGroupLabels[group]}</h4>
              <CopyButton text={jdGroupToText(analysis, group)} label="Copy section" />
            </div>
            <Findings items={analysis[group]} />
          </section>
        ))}
      </div>
    </div>
  );
}

function Findings({ items }: { items: JdFinding[] }) {
  if (!items.length) return <p className="mt-3 text-sm text-muted">No findings in this section.</p>;
  return (
    <ol className="mt-3 grid gap-4">
      {items.map((item, index) => (
        <li key={`${item.requirement}-${index}`} className="grid gap-1.5">
          <div className="flex flex-wrap items-start gap-2">
            <span className="mono data-num text-primary">{String(index + 1).padStart(2, "0")}</span>
            <p className="text-sm font-medium">{item.requirement}</p>
            <Badge tone={statusTone[item.status]} className="ml-auto shrink-0">
              {item.status.replace(/_/g, " ")}
            </Badge>
          </div>
          <p className="pl-7 text-sm leading-relaxed text-muted">{item.explanation}</p>
          <p className="pl-7 text-xs leading-relaxed text-muted">
            CV evidence: <span className="text-foreground">“{item.cvEvidence}”</span>
          </p>
        </li>
      ))}
    </ol>
  );
}
