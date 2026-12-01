import { describe, expect, it } from "vitest";
import { MAX_CV_BYTES, sanitizeCvFileName, validateCvFile } from "@/lib/resume/text";

const pdfBytes = new TextEncoder().encode("%PDF-1.7\n1 0 obj\n");
const docxBytes = new TextEncoder().encode("PK\u0003\u0004rest");

describe("CV file validation", () => {
  it("accepts a PDF with a valid header", () => {
    const result = validateCvFile({
      name: "My CV.pdf",
      type: "application/pdf",
      size: pdfBytes.length,
      bytes: pdfBytes,
    });
    expect(result).toEqual({ ok: true, kind: "pdf", safeName: "My-CV.pdf" });
  });

  it("accepts a DOCX with a zip header", () => {
    const result = validateCvFile({
      name: "resume final.docx",
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      size: docxBytes.length,
      bytes: docxBytes,
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.safeName).toBe("resume-final.docx");
  });

  it("rejects a mismatched magic header", () => {
    const result = validateCvFile({
      name: "fake.pdf",
      type: "application/pdf",
      size: pdfBytes.length,
      bytes: new TextEncoder().encode("not a pdf"),
    });
    expect(result).toEqual({ ok: false, error: "The PDF header is missing or invalid." });
  });

  it("rejects unsupported extensions and oversized files", () => {
    expect(
      validateCvFile({ name: "cv.doc", type: "application/msword", size: 10, bytes: docxBytes }).ok,
    ).toBe(false);
    expect(
      validateCvFile({
        name: "cv.pdf",
        type: "application/pdf",
        size: MAX_CV_BYTES + 1,
        bytes: pdfBytes,
      }).ok,
    ).toBe(false);
  });

  it("keeps storage names free of path separators", () => {
    expect(sanitizeCvFileName("../../cv final v2.pdf", "pdf")).toBe("cv-final-v2.pdf");
  });
});
