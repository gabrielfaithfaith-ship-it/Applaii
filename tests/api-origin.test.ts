import { describe, expect, it } from "vitest";
import { isSameOriginRequest } from "@/lib/api-origin";

function request(headers: Record<string, string>) {
  return new Request("http://localhost:3000/api/cv/upload", { method: "POST", headers });
}

describe("mutating API origin checks", () => {
  it("accepts a matching direct origin", () => {
    expect(
      isSameOriginRequest(
        request({ origin: "http://localhost:3000", host: "localhost:3000" }),
      ),
    ).toBe(true);
  });

  it("accepts the public host when behind a proxy", () => {
    expect(
      isSameOriginRequest(
        request({
          origin: "https://applaii.example",
          host: "127.0.0.1:3000",
          "x-forwarded-host": "applaii.example, 127.0.0.1:3000",
        }),
      ),
    ).toBe(true);
  });

  it("accepts a browser same-origin fetch header without Origin", () => {
    expect(
      isSameOriginRequest(request({ host: "localhost:3000", "sec-fetch-site": "same-origin" })),
    ).toBe(true);
  });

  it("rejects a mismatched or missing origin", () => {
    expect(
      isSameOriginRequest(request({ origin: "https://other.example", host: "localhost:3000" })),
    ).toBe(false);
    expect(isSameOriginRequest(request({ host: "localhost:3000" }))).toBe(false);
  });
});
