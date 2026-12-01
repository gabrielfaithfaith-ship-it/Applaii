/**
 * Pure file validation and document text extraction. These helpers never write
 * to storage and never call an AI provider.
 */

export const MAX_CV_BYTES = 10 * 1024 * 1024;
export const MAX_CV_PAGES = 40;
export const MAX_CV_TEXT_CHARS = 120_000;

export type CvKind = "pdf" | "docx";

export type CvFileInput = {
  name: string;
  type: string;
  size: number;
  bytes: Uint8Array;
};

export type CvFileValidation =
  | { ok: true; kind: CvKind; safeName: string }
  | { ok: false; error: string };

const acceptedTypes: Record<CvKind, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

function startsWith(bytes: Uint8Array, prefix: string) {
  if (bytes.length < prefix.length) return false;
  for (let index = 0; index < prefix.length; index += 1) {
    if (bytes[index] !== prefix.charCodeAt(index)) return false;
  }
  return true;
}

export function sanitizeCvFileName(name: string, kind: CvKind) {
  const withoutExtension = name.replace(/\.[^.]+$/, "");
  const base = withoutExtension
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "")
    .slice(0, 100);
  return `${base || "cv"}.${kind}`;
}

export function validateCvFile(file: CvFileInput): CvFileValidation {
  if (file.size <= 0) return { ok: false, error: "The file is empty." };
  if (file.size > MAX_CV_BYTES) return { ok: false, error: "Use a file smaller than 10 MB." };

  const lowerName = file.name.toLowerCase();
  const kind: CvKind | null = lowerName.endsWith(".pdf")
    ? "pdf"
    : lowerName.endsWith(".docx")
      ? "docx"
      : null;

  if (!kind) return { ok: false, error: "Only PDF and DOCX files are accepted." };
  if (file.type !== acceptedTypes[kind]) {
    return { ok: false, error: `The file type does not match a ${kind.toUpperCase()} document.` };
  }
  if (kind === "pdf" && !startsWith(file.bytes, "%PDF-")) {
    return { ok: false, error: "The PDF header is missing or invalid." };
  }
  if (kind === "docx" && !startsWith(file.bytes, "PK\u0003\u0004")) {
    return { ok: false, error: "The DOCX archive header is missing or invalid." };
  }

  return { ok: true, kind, safeName: sanitizeCvFileName(file.name, kind) };
}

/** Normalise text so evidence quotes survive line wraps and punctuation variants. */
export function normalizeForEvidence(value: string) {
  return value
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2013|\u2014/g, "-")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function evidenceFound(sourceText: string, evidence: string) {
  const needle = normalizeForEvidence(evidence).replace(/^["']+|["']+$/g, "");
  if (needle.length < 3) return false;
  return normalizeForEvidence(sourceText).includes(needle);
}

export async function extractDocumentText(bytes: Uint8Array, kind: CvKind) {
  if (kind === "pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(bytes, { maxImageSize: 16_777_216 });
    if (pdf.numPages > MAX_CV_PAGES) {
      throw new Error(`Use a PDF with ${MAX_CV_PAGES} pages or fewer.`);
    }
    const result = await extractText(pdf, { mergePages: true });
    const text = Array.isArray(result.text) ? result.text.join("\n\n") : result.text;
    const cleaned = text.replace(/\u0000/g, "").trim();
    if (!cleaned) throw new Error("No selectable text was found in the PDF.");
    return cleaned.slice(0, MAX_CV_TEXT_CHARS);
  }

  const mammothModule = await import("mammoth");
  const mammoth = "default" in mammothModule ? mammothModule.default : mammothModule;
  const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
  const cleaned = result.value.replace(/\u0000/g, "").trim();
  if (!cleaned) throw new Error("No readable text was found in the DOCX file.");
  return cleaned.slice(0, MAX_CV_TEXT_CHARS);
}
