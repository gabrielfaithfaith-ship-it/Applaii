import { evidenceFound } from "@/lib/resume/text";

export const NO_EVIDENCE_SENTENCE = "No supporting evidence in the CV.";

export function grounded(source: string, evidence: string) {
  return evidenceFound(source, evidence);
}

/** Keep only findings whose quoted evidence actually appears in the source. */
export function groundedOnly<T extends { evidence: string }>(items: T[], source: string): T[] {
  return items.filter((item) => grounded(source, item.evidence));
}

/** Keep only grounding entries whose quoted evidence really appears in the source. */
export function verifiedGrounding(
  cvText: string,
  jobDescription: string,
  grounding: Array<{ claim: string; evidence: string }>,
) {
  const source = `${cvText}\n${jobDescription}`;
  return grounding.filter((item) => grounded(source, item.evidence));
}

export function groundedCoverLetter(
  cvText: string,
  jobDescription: string,
  letter: string,
  grounding: Array<{ claim: string; evidence: string }>,
) {
  const source = `${cvText}\n${jobDescription}`;
  return (
    grounding.length > 0 &&
    grounding.every(
      (item) => grounded(letter, item.claim) && grounded(source, item.evidence),
    )
  );
}
