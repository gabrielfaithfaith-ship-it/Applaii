import "server-only";

import { mutateSession } from "./fs-store";
import { remainingFor, type AnalysisTool, type Remaining, type StoredAnalysis, type StoredDocument, type StoredMessage } from "./types";

export async function addDocument(tokenHash: string, document: StoredDocument) {
  await mutateSession(tokenHash, (state) => {
    state.documents.unshift(document);
  });
}

export async function findDocument(tokenHash: string, documentId: string) {
  return mutateSession(tokenHash, (state) =>
    state.documents.find((document) => document.id === documentId) ?? null,
  );
}

export async function addAnalysis(tokenHash: string, analysis: StoredAnalysis) {
  await mutateSession(tokenHash, (state) => {
    state.analyses.unshift(analysis);
  });
}

export async function latestAnalysis(tokenHash: string, tool: AnalysisTool) {
  return mutateSession(
    tokenHash,
    (state) => state.analyses.find((analysis) => analysis.tool === tool) ?? null,
  );
}

export async function appendMessages(tokenHash: string, messages: StoredMessage[]) {
  await mutateSession(tokenHash, (state) => {
    state.messages.push(...messages);
  });
}

export async function conversation(tokenHash: string) {
  return mutateSession(tokenHash, (state) => state.messages);
}

export async function sessionSnapshot(tokenHash: string) {
  return mutateSession(tokenHash, (state) => ({
    documents: state.documents.map((document) => ({
      id: document.id,
      name: document.name,
      mimeType: document.mimeType,
      size: document.size,
      storageName: document.storageName,
      createdAt: document.createdAt,
      expiresAt: document.expiresAt,
    })),
    analyses: state.analyses,
    messages: state.messages,
    remaining: remainingFor(state) as Remaining,
    expiresAt: state.expiresAt,
  }));
}
