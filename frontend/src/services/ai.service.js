import { apiFetch } from "@/lib/api-client";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080/api/v1";

// AI endpoints live at /api/ai/* on the host root — NOT under /api/v1.
const AI_BASE_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, "");

const FALLBACK_BY_STATUS = {
  400: "Invalid request. Please check your input.",
  401: "Please sign in again.",
  403: "You don't have permission to perform this action.",
  404: "Not found.",
  413: "Input or file is too large.",
  429: "Too many requests. Please wait a moment and try again.",
  500: "Server error. Please try again later.",
  502: "AI response failed. Please try again.",
  503: "AI assistant is temporarily unavailable. Please try again later.",
  504: "AI took too long to respond. Please try again.",
};

async function handleAiResponse(response) {
  const text = await response.text();
  const result = text ? JSON.parse(text) : {};

  if (!response.ok || result.success === false) {
    const err = new Error(
      result.message ||
        FALLBACK_BY_STATUS[response.status] ||
        `Request failed (${response.status})`
    );
    err.status = response.status;
    err.errorCode = result.errorCode;
    throw err;
  }

  return result;
}

/**
 * POST /api/ai/rag/chat
 * Body: { question (max 2000), conversationId (max 100) }
 * Response: { answer: string, sources: [{ documentId, fileName, pageNumber }] }
 */
export async function askRagChat({ question, conversationId }) {
  const response = await apiFetch(`${AI_BASE_URL}/api/ai/rag/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, conversationId }),
  });
  return handleAiResponse(response);
}

/**
 * POST /api/ai/pdf/ingest  (HOSPITAL_ADMIN only)
 * Multipart form-data, field name: "file"
 * Response: Document[] — array of ingested chunks
 */
export async function uploadHospitalPdf(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiFetch(`${AI_BASE_URL}/api/ai/pdf/ingest`, {
    method: "POST",
    body: formData,
  });
  return handleAiResponse(response);
}

/**
 * GET /api/ai/pdf/documents  (HOSPITAL_ADMIN only)
 * Response: [{ documentId, fileName, totalChunks }]
 * (Flat array — not wrapped in { success, data })
 */
export async function getUploadedDocuments() {
  const response = await apiFetch(`${AI_BASE_URL}/api/ai/pdf/documents`);
  const result = await handleAiResponse(response);
  return Array.isArray(result) ? result : [];
}

/**
 * DELETE /api/ai/pdf/{documentId}  (HOSPITAL_ADMIN only)
 * Response: 204 No Content
 */
export async function deleteUploadedDocument(documentId) {
  const response = await apiFetch(
    `${AI_BASE_URL}/api/ai/pdf/${encodeURIComponent(documentId)}`,
    { method: "DELETE" }
  );
  return handleAiResponse(response);
}

/**
 * Turn raw Document[] upload response into a UI-friendly summary.
 * Backend has no dedicated upload DTO — derive from first chunk metadata.
 */
export function summarizeIngestResponse(documents) {
  if (!Array.isArray(documents) || documents.length === 0) return null;

  const meta = documents[0]?.metadata || {};
  const pageNumbers = new Set(
    documents
      .map((d) => d?.metadata?.page_number)
      .filter((p) => p !== undefined && p !== null)
  );

  return {
    documentId: meta.documentId || null,
    fileName: meta.file_name || null,
    chunkCount: documents.length,
    pageCount: pageNumbers.size || null,
  };
}