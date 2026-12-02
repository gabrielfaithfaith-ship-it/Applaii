import { describe, expect, it } from "vitest";
import { grounded, groundedCoverLetter, groundedOnly, NO_EVIDENCE_SENTENCE, verifiedGrounding } from "@/lib/ai/grounding";
import { cvAnalysisToText, cvSectionToText } from "@/lib/result-text";
import type { CvAnalysis } from "@/lib/anonymous/types";

const cvText = "Jordan Lee\nOperations coordinator with SQL reporting experience.\nSkills: SQL, Coordination";

describe("evidence grounding", () => {
  it("matches quoted evidence across whitespace and punctuation variants", () => {
    expect(grounded(cvText, "Operations coordinator with SQL reporting experience")).toBe(true);
    expect(grounded(cvText, "Senior data scientist with ten years of experience")).toBe(false);
  });

  it("drops findings whose evidence is not present", () => {
    const result = groundedOnly(
      [
        { title: "SQL reporting", explanation: "Directly stated.", evidence: "SQL reporting experience" },
        { title: "Python expert", explanation: "Not in document.", evidence: "Python expert" },
      ],
      cvText,
    );
    expect(result.map((item) => item.title)).toEqual(["SQL reporting"]);
  });

  it("rejects cover letter grounding that is absent from the letter or source", () => {
    const jd = "Requires SQL reporting and stakeholder communication.";
    expect(
      groundedCoverLetter(
        cvText,
        jd,
        "I have used SQL for reporting. I led ten launches.",
        [
          { claim: "I have used SQL", evidence: "SQL reporting experience" },
          { claim: "I led ten launches", evidence: "led ten launches" },
        ],
      ),
    ).toBe(false);
    expect(
      groundedCoverLetter(cvText, jd, "I have used SQL for reporting.", [
        { claim: "I have used SQL", evidence: "SQL reporting experience" },
      ]),
    ).toBe(true);
    expect(NO_EVIDENCE_SENTENCE).toBe("No supporting evidence in the CV.");
  });

  it("keeps only cover letter citations that appear verbatim in the source", () => {
    const kept = verifiedGrounding(cvText, "Requires SQL reporting.", [
      { claim: "I report with SQL", evidence: "SQL reporting experience" },
      { claim: "I led ten launches", evidence: "led ten launches" },
    ]);
    expect(kept).toHaveLength(1);
    expect(kept[0]?.evidence).toBe("SQL reporting experience");
  });
});

describe("copyable result text", () => {
  const analysis: CvAnalysis = {
    summary: "Your CV shows coordination and SQL reporting experience.",
    strengths: [
      {
        title: "SQL reporting",
        explanation: "Stated in your summary.",
        evidence: "SQL reporting experience",
      },
    ],
    weaknesses: [],
    missingInformation: [],
    vagueDescriptions: [],
    formatting: [],
    ats: [],
    recommendations: [],
  };

  it("includes the real finding and its evidence in a section copy", () => {
    const text = cvSectionToText(analysis, "strengths");
    expect(text).toContain("Strengths");
    expect(text).toContain("SQL reporting");
    expect(text).toContain("SQL reporting experience");
    expect(text).not.toContain("Copy section");
  });

  it("includes every section in a full copy", () => {
    const full = cvAnalysisToText(analysis);
    expect(full).toContain("APPLAII CV ANALYSIS");
    expect(full).toContain("ATS concerns");
    expect(full).toContain("Prioritised recommendations");
  });
});
