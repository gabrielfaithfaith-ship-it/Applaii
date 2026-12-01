"use client";

import {
  BriefcaseBusiness,
  Compass,
  FileText,
  LoaderCircle,
  PenLine,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Alert, Badge, Button, TextArea } from "@/components/ui/primitives";
import { Chat, type ChatTurn } from "@/components/workspace/chat";
import { CopyButton, DownloadButton } from "@/components/workspace/result-actions";
import { CvResult } from "@/components/workspace/cv-result";
import { JdResult } from "@/components/workspace/jd-result";
import { useStream } from "@/components/workspace/use-stream";
import {
  ANON_LIMITS,
  type CvAnalysis,
  type JdAnalysis,
  type Remaining,
  type ToolId,
} from "@/lib/anonymous/types";
import { cvAnalysisToText } from "@/lib/result-text";

type DocumentInfo = { id: string; name: string; expiresAt: string };
type CoverLetter = {
  letter: string;
  grounding: Array<{ claim: string; evidence: string }>;
};
type Snapshot = {
  documents: Array<Omit<DocumentInfo, "expiresAt"> & { expiresAt: string }>;
  analyses: Array<{ tool: string; result: unknown }>;
  messages: Array<{ role: "user" | "assistant"; tool: string; content: string }>;
  remaining: Remaining | null;
  expiresAt: string;
};

const toolLabels: Record<ToolId, string> = {
  cv_analysis: "CV analyses",
  follow_up: "CV questions",
  jd_analysis: "Job analyses",
  cover_letter: "Cover letters",
  career_guidance: "Guidance turns",
};

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = (await response.json()) as T & { error?: { message?: string } };
  if (!response.ok) throw new Error(payload.error?.message ?? "The request failed.");
  return payload;
}

export function CareerWorkspace() {
  const [document, setDocument] = useState<DocumentInfo | null>(null);
  const [cvAnalysis, setCvAnalysis] = useState<CvAnalysis | null>(null);
  const [jdAnalysis, setJdAnalysis] = useState<JdAnalysis | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [coverLetter, setCoverLetter] = useState<CoverLetter | null>(null);
  const [careerAnswer, setCareerAnswer] = useState("");
  const [careerBackground, setCareerBackground] = useState("");
  const [careerGoal, setCareerGoal] = useState("");
  const [careerTurns, setCareerTurns] = useState<ChatTurn[]>([]);
  const [followUpTurns, setFollowUpTurns] = useState<ChatTurn[]>([]);
  const [remaining, setRemaining] = useState<Remaining | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [hydrating, setHydrating] = useState(true);
  const [busy, setBusy] = useState({ cv: false, jd: false, letter: false, reset: false });
  const [cvError, setCvError] = useState<string | null>(null);
  const [jdError, setJdError] = useState<string | null>(null);
  const [letterError, setLetterError] = useState<string | null>(null);
  const [careerError, setCareerError] = useState<string | null>(null);

  const followUp = useStream();
  const career = useStream();

  useEffect(() => {
    let active = true;
    fetch("/api/anon/state")
      .then(async (response) => {
        if (!response.ok) throw new Error("The session could not be loaded.");
        return (await response.json()) as Snapshot;
      })
      .then((snapshot) => {
        if (!active) return;
        const latest = snapshot.documents[0];
        if (latest) setDocument({ id: latest.id, name: latest.name, expiresAt: latest.expiresAt });
        const find = (tool: string) => snapshot.analyses.find((item) => item.tool === tool)?.result;
        const cv = find("cv_analysis") as CvAnalysis | undefined;
        const jd = find("jd_analysis") as JdAnalysis | undefined;
        const letter = find("cover_letter") as CoverLetter | undefined;
        const guidance = find("career_guidance") as { text?: string } | undefined;
        if (cv) setCvAnalysis(cv);
        if (jd) setJdAnalysis(jd);
        if (letter?.letter) setCoverLetter(letter);
        if (guidance?.text) {
          setCareerAnswer(guidance.text);
          setCareerTurns((turns) =>
            turns.length ? turns : [{ role: "assistant", content: guidance.text as string }],
          );
        }
        setCareerTurns((turns) =>
          turns.length
            ? turns
            : snapshot.messages
                .filter((message) => message.tool === "career_guidance")
                .map((message) => ({ role: message.role, content: message.content })),
        );
        setRemaining(snapshot.remaining);
        setExpiresAt(snapshot.expiresAt);
      })
      .catch(() => {
        if (active) setCvError("Your temporary session could not be loaded. Refresh to try again.");
      })
      .finally(() => {
        if (active) setHydrating(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function updateRemaining(value?: Record<string, number>) {
    if (value) setRemaining(value as Remaining);
  }

  async function onUpload(file: File) {
    setCvError(null);
    setBusy((state) => ({ ...state, cv: true }));
    const form = new FormData();
    form.set("file", file);
    try {
      const response = await fetch("/api/anon/cv", { method: "POST", body: form });
      const payload = (await response.json()) as {
        error?: { message?: string };
        documentId: string;
        analysis: CvAnalysis;
        remaining: Remaining;
        expiresAt: string;
      };
      if (!response.ok) throw new Error(payload.error?.message ?? "The CV could not be analysed.");
      setDocument({ id: payload.documentId, name: file.name, expiresAt: payload.expiresAt });
      setCvAnalysis(payload.analysis);
      setRemaining(payload.remaining);
      setExpiresAt(payload.expiresAt);
      setJdAnalysis(null);
      setCoverLetter(null);
      setFollowUpTurns([]);
      followUp.reset();
    } catch (error) {
      setCvError(error instanceof Error ? error.message : "The CV could not be analysed.");
    } finally {
      setBusy((state) => ({ ...state, cv: false }));
    }
  }

  async function onJobAnalysis(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!document) return;
    setJdError(null);
    setBusy((state) => ({ ...state, jd: true }));
    try {
      const payload = await postJson<{ analysis: JdAnalysis; remaining: Remaining }>(
        "/api/anon/jd",
        { documentId: document.id, jobDescription },
      );
      setJdAnalysis(payload.analysis);
      setRemaining(payload.remaining);
    } catch (error) {
      setJdError(error instanceof Error ? error.message : "The job description could not be analysed.");
    } finally {
      setBusy((state) => ({ ...state, jd: false }));
    }
  }

  async function onCoverLetter() {
    if (!document) return;
    setLetterError(null);
    setBusy((state) => ({ ...state, letter: true }));
    try {
      const payload = await postJson<CoverLetter & { remaining: Remaining }>(
        "/api/anon/cover-letter",
        { documentId: document.id, jobDescription },
      );
      setCoverLetter({ letter: payload.letter, grounding: payload.grounding });
      setRemaining(payload.remaining);
    } catch (error) {
      setLetterError(error instanceof Error ? error.message : "The cover letter could not be generated.");
    } finally {
      setBusy((state) => ({ ...state, letter: false }));
    }
  }

  function askCareer(question?: string) {
    setCareerError(null);
    career.run(
      "/api/anon/career",
      { background: careerBackground, goal: careerGoal, question },
      (answer, done) => {
        setCareerAnswer(answer);
        setCareerTurns((turns) => [
          ...turns,
          { role: "user", content: question ?? careerGoal },
          { role: "assistant", content: answer },
        ]);
        updateRemaining(done.remaining);
      },
    );
  }

  function askFollowUp(question: string) {
    if (!document) return;
    followUp.run(
      "/api/anon/follow-up",
      { documentId: document.id, question },
      (answer, done) => {
        setFollowUpTurns((turns) => [
          ...turns,
          { role: "user", content: question },
          { role: "assistant", content: answer },
        ]);
        updateRemaining(done.remaining);
      },
    );
  }

  async function resetSession() {
    setBusy((state) => ({ ...state, reset: true }));
    try {
      await postJson<{ ok: boolean }>("/api/anon/reset", {});
      window.location.reload();
    } catch {
      setCvError("The session could not be cleared. Refresh the page and try again.");
      setBusy((state) => ({ ...state, reset: false }));
    }
  }

  const hasJobDescription = jobDescription.trim().length >= 40;
  const evidenceText =
    coverLetter?.grounding
      .map((item, index) => `${index + 1}. ${item.claim}\nEvidence: "${item.evidence}"`)
      .join("\n\n") ?? "";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-0 border border-border lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="min-w-0 border-b border-border bg-[#171717] px-5 py-6 text-white lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:border-r lg:border-b-0 lg:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="mono text-primary-light">Temporary session</p>
          <Badge tone="success" className="border-white/15 bg-white/10 text-white">
            Anonymous
          </Badge>
        </div>
        <h2 className="mt-4 text-xl leading-tight">Your workspace, without an account.</h2>
        <p className="mt-3 text-sm leading-relaxed text-white/60">
          Files and results are held only for this session and deleted automatically. Nothing here is
          public.
        </p>

        <div className="mt-7 border-t border-white/15 pt-5">
          <p className="mono text-white/50">Remaining this session</p>
          <dl className="mt-3 grid gap-2.5">
            {(Object.keys(ANON_LIMITS) as ToolId[]).map((tool) => (
              <div key={tool} className="flex items-center justify-between gap-3 text-sm">
                <dt className="text-white/70">{toolLabels[tool]}</dt>
                <dd className="data-num font-medium">
                  {hydrating || !remaining ? "—" : remaining[tool]}
                  <span className="text-white/60">/{ANON_LIMITS[tool]}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {expiresAt ? (
          <p className="mt-6 border-t border-white/15 pt-4 text-xs text-white/50">
            Session data expires at {new Date(expiresAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
            .
          </p>
        ) : null}

        <Button
          variant="secondary"
          onClick={resetSession}
          disabled={busy.reset}
          className="mt-5 w-full border-white/20 bg-transparent text-white hover:bg-white/10"
        >
          <RotateCcw size={15} aria-hidden="true" />
          {busy.reset ? "Clearing…" : "Start a fresh session"}
        </Button>
        <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-white/50">
          <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          Uploaded files are stored outside the public site and are never served directly.
        </p>
      </aside>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 p-5 sm:p-7 lg:p-9">
        <ToolSection
          number="01"
          icon={<FileText size={18} aria-hidden="true" />}
          title="CV analysis"
          description="Upload your CV and receive a grounded review of strengths, gaps, vague writing, formatting and ATS concerns."
        >
          <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div className="grid gap-4">
              <label className="grid gap-2">
                <span className="text-sm font-medium">Upload a PDF or DOCX CV</span>
                <input
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void onUpload(file);
                    event.target.value = "";
                  }}
                  disabled={busy.cv}
                  className="field file:mr-3 file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-primary-foreground"
                />
                <span className="text-xs text-muted">Maximum 10 MB. Text must be selectable.</span>
              </label>

              {busy.cv ? (
                <div className="flex items-center gap-2 border-l-4 border-primary bg-primary-soft/60 p-4 text-sm">
                  <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
                  Analysing the uploaded document with the AI provider…
                </div>
              ) : null}
              {cvError ? (
                <Alert tone="error" title="CV analysis did not complete">
                  {cvError}
                </Alert>
              ) : null}
              {document ? (
                <div className="border border-border bg-surface p-4">
                  <p className="mono text-muted">Current document</p>
                  <p className="mt-1 text-sm font-medium">{document.name}</p>
                  {cvAnalysis ? (
                    <div className="mt-3">
                      <CopyButton text={cvAnalysisToText(cvAnalysis)} label="Copy analysis" />
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-muted">
                  No CV in this session yet. Upload one to use the other tools.
                </p>
              )}
            </div>
            <div>
              {cvAnalysis ? (
                <p className="text-sm leading-relaxed text-muted">
                  Analysis is complete and remains visible while you ask follow-up questions.
                </p>
              ) : (
                <p className="text-sm leading-relaxed text-muted">
                  Your analysis will appear here with a copy action for the full report and for each
                  section.
                </p>
              )}
            </div>
          </div>

          {cvAnalysis ? <CvResult analysis={cvAnalysis} /> : null}

          {cvAnalysis && document ? (
            <Chat
              title="Ask about your CV analysis"
              description="Answers use the uploaded CV, the analysis above and earlier questions in this session."
              turns={followUpTurns}
              streaming={followUp.text}
              pending={followUp.pending}
              error={followUp.error}
              placeholder="Which weakness should I address first, and why?"
              submitLabel="Ask AI"
              onSubmit={askFollowUp}
            />
          ) : null}
        </ToolSection>

        <ToolSection
          number="02"
          icon={<BriefcaseBusiness size={18} aria-hidden="true" />}
          title="Job description analysis"
          description="Paste a real job description. The AI compares its requirements with evidence in your uploaded CV."
        >
          {document ? (
            <form onSubmit={onJobAnalysis} className="grid gap-4">
              <TextArea
                id="job-description"
                label="Job description"
                value={jobDescription}
                onChange={(event) => setJobDescription(event.target.value)}
                placeholder="Paste the responsibilities and requirements from the role you are targeting…"
                rows={7}
                maxLength={12_000}
              />
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={!hasJobDescription || busy.jd}>
                  {busy.jd ? "Comparing…" : "Compare with my CV"}
                </Button>
                <span className="text-xs text-muted">
                  {jobDescription.trim().length.toLocaleString()} characters
                </span>
              </div>
              {jdError ? (
                <Alert tone="error" title="Job analysis did not complete">
                  {jdError}
                </Alert>
              ) : null}
            </form>
          ) : (
            <p className="text-sm text-muted">
              Upload a CV first so the AI has evidence to compare against.
            </p>
          )}
          {jdAnalysis ? <JdResult analysis={jdAnalysis} /> : null}
        </ToolSection>

        <ToolSection
          number="03"
          icon={<PenLine size={18} aria-hidden="true" />}
          title="Cover letter"
          description="Generate a letter from the same CV and job description. Claims are checked against the source text before the letter is saved."
        >
          {document && hasJobDescription ? (
            <div className="grid gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <Button onClick={onCoverLetter} disabled={busy.letter}>
                  {busy.letter ? "Writing…" : "Generate cover letter"}
                </Button>
                <span className="text-xs text-muted">Uses the job description above.</span>
              </div>
              {letterError ? (
                <Alert tone="error" title="Cover letter did not complete">
                  {letterError}
                </Alert>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-muted">
              Upload a CV and paste a job description to generate a letter.
            </p>
          )}

          {coverLetter ? (
            <div className="mt-6 border-t border-border pt-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-lg font-medium">Generated letter</h3>
                <div className="flex flex-wrap gap-2">
                  <CopyButton text={coverLetter.letter} label="Copy letter" />
                  <DownloadButton
                    text={coverLetter.letter}
                    filename="applaii-cover-letter.txt"
                  />
                </div>
              </div>
              <div className="mt-4 whitespace-pre-wrap border-l-4 border-primary bg-surface p-5 text-sm leading-relaxed">
                {coverLetter.letter}
              </div>
              {coverLetter.grounding.length ? (
                <details className="mt-5 border-t border-border pt-4">
                  <summary className="cursor-pointer text-sm font-medium">
                    Evidence used in this letter
                  </summary>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <CopyButton text={evidenceText} label="Copy evidence" />
                  </div>
                  <ol className="mt-3 grid gap-3 text-sm text-muted">
                    {coverLetter.grounding.map((item, index) => (
                      <li key={`${item.claim}-${index}`} className="border-l-2 border-primary/30 pl-3">
                        <p className="text-foreground">{item.claim}</p>
                        <p className="mt-1 text-xs">“{item.evidence}”</p>
                      </li>
                    ))}
                  </ol>
                </details>
              ) : null}
            </div>
          ) : null}
        </ToolSection>

        <ToolSection
          number="04"
          icon={<Compass size={18} aria-hidden="true" />}
          title="Career guidance"
          description="Describe your background and goal. Ask follow-up questions; the session keeps the conversation context."
        >
          <div className="grid gap-4">
            <TextArea
              id="career-background"
              label="Your background"
              value={careerBackground}
              onChange={(event) => setCareerBackground(event.target.value)}
              placeholder="Summarise your experience, education, skills and constraints…"
              rows={5}
              maxLength={12_000}
            />
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-0 flex-1">
                <TextArea
                  id="career-goal"
                  label="What are you working toward?"
                  value={careerGoal}
                  onChange={(event) => setCareerGoal(event.target.value)}
                  placeholder="e.g. Move into product operations within a year"
                  rows={2}
                  maxLength={1200}
                />
              </div>
              {cvAnalysis ? (
                <Button
                  variant="secondary"
                  onClick={() => setCareerBackground(cvAnalysis.summary)}
                  className="mb-0.5"
                >
                  Use my CV analysis
                </Button>
              ) : null}
              <Button
                onClick={() => askCareer()}
                disabled={
                  career.pending ||
                  careerBackground.trim().length < 20 ||
                  careerGoal.trim().length < 3
                }
                className="mb-0.5"
              >
                {career.pending ? "Thinking…" : "Get guidance"}
              </Button>
            </div>
            {careerError ? (
              <Alert tone="error" title="Career guidance did not complete">
                {careerError}
              </Alert>
            ) : null}
            {careerAnswer ? (
              <div className="border-t border-border pt-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="text-base font-medium">Latest guidance</h3>
                  <div className="flex flex-wrap gap-2">
                    <CopyButton text={careerAnswer} label="Copy recommendations" />
                    <DownloadButton
                      text={careerAnswer}
                      filename="applaii-career-guidance.txt"
                    />
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{careerAnswer}</p>
              </div>
            ) : null}
            <Chat
              title="Continue the conversation"
              description="Follow-ups stay in this temporary session and use the guidance above as context."
              turns={careerTurns}
              streaming={career.text}
              pending={career.pending}
              error={career.error}
              placeholder="What should I work on first?"
              submitLabel="Ask AI"
              onSubmit={(question) => askCareer(question)}
            />
          </div>
        </ToolSection>
      </div>
    </div>
  );
}

function ToolSection({
  number,
  icon,
  title,
  description,
  children,
}: {
  number: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 scroll-mt-24 border border-border bg-background">
      <header className="flex flex-col gap-3 border-b border-border bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center bg-primary text-primary-foreground">
            {icon}
          </span>
          <div>
            <p className="mono text-primary">{number}</p>
            <h2 className="mt-0.5 text-lg font-medium">{title}</h2>
          </div>
        </div>
        <p className="max-w-lg text-sm leading-relaxed text-muted sm:text-right">{description}</p>
      </header>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}
