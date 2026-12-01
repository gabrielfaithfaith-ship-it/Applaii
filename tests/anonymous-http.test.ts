import { describe, expect, it } from "vitest";
import { rejectCrossOrigin, rejectMissingAiConfig } from "@/lib/anonymous/http";

function request(headers: Record<string, string>) {
  return new Request("http://localhost:3000/api/anon/cv", { method: "POST", headers });
}

describe("anonymous endpoint guards", () => {
  it("rejects cross-site calls before any AI or storage work", async () => {
    const blocked = rejectCrossOrigin(
      request({ origin: "https://other.example", host: "localhost:3000" }),
    );
    expect(blocked?.status).toBe(403);
    const body = (await blocked?.json()) as { error: { code: string } };
    expect(body.error.code).toBe("forbidden");
  });

  it("allows browser same-origin requests that omit Origin", () => {
    expect(
      rejectCrossOrigin(request({ host: "localhost:3000", "sec-fetch-site": "same-origin" })),
    ).toBeNull();
  });

  it("fails closed when the AI provider is not configured", async () => {
    const previous = process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    try {
      const blocked = rejectMissingAiConfig();
      expect(blocked?.status).toBe(503);
      const body = (await blocked?.json()) as { error: { code: string } };
      expect(body.error.code).toBe("unconfigured");
    } finally {
      if (previous === undefined) delete process.env.OPENAI_API_KEY;
      else process.env.OPENAI_API_KEY = previous;
    }
  });
});
