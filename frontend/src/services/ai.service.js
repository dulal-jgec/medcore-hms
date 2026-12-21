import { apiFetch } from "@/lib/api-client";

// Independent MedNexa AI service
const AI_BASE_URL = (
  process.env.NEXT_PUBLIC_MEDNEXA_API_URL ||
  "http://localhost:8081"
).replace(/\/+$/, "");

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
  let result = {};

  if (text) {
    try {
      result = JSON.parse(text) ?? {};
    } catch {
      const err = new Error(
        FALLBACK_BY_STATUS[response.status] ||
          "AI service returned an unexpected response."
      );

      err.status = response.status;
      throw err;
    }
  }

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
 * Body: { question, conversationId }
 * Response: { answer, sources }
 */
export async function askRagChat({ question, conversationId }) {
  const response = await apiFetch(
    `${AI_BASE_URL}/api/ai/rag/chat`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ question, conversationId }),
    }
  );

  return handleAiResponse(response);
}

/**
 * POST /api/ai/pdf/ingest
 * HOSPITAL_ADMIN only
 */
export async function uploadHospitalPdf(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiFetch(
    `${AI_BASE_URL}/api/ai/pdf/ingest`,
    {
      method: "POST",
      body: formData,
    }
  );

  return handleAiResponse(response);
}

/**
 * GET /api/ai/pdf/documents
 * HOSPITAL_ADMIN only
 */
export async function getUploadedDocuments() {
  const response = await apiFetch(
    `${AI_BASE_URL}/api/ai/pdf/documents`
  );

  const result = await handleAiResponse(response);

  return Array.isArray(result) ? result : [];
}

/**
 * DELETE /api/ai/pdf/{documentId}
 * Response: 204 No Content
 */
export async function deleteUploadedDocument(documentId) {
  const response = await apiFetch(
    `${AI_BASE_URL}/api/ai/pdf/${encodeURIComponent(documentId)}`,
    {
      method: "DELETE",
    }
  );

  return handleAiResponse(response);
}

/**
 * Convert raw Document[] into a UI-friendly summary.
 */
export function summarizeIngestResponse(documents) {
  if (!Array.isArray(documents) || documents.length === 0) {
    return null;
  }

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