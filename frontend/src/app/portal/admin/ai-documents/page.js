"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Upload,
  FileText,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  FileUp,
  Trash2,
  RefreshCw,
  Database,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import {
  uploadHospitalPdf,
  summarizeIngestResponse,
  getUploadedDocuments,
  deleteUploadedDocument,
} from "@/services/ai.service";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

function formatFileSize(bytes) {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateFile(file) {
  if (!file) return "Please select a PDF file.";
  const isPdf =
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) return "Only PDF files are allowed.";
  if (file.size === 0) return "File is empty.";
  if (file.size > MAX_FILE_SIZE) {
    return `File is too large. Maximum size is 5 MB (yours is ${formatFileSize(
      file.size
    )}).`;
  }
  return null;
}

export default function AiDocumentsPage() {
  const user = useAuthStore((s) => s.user);
  const isHospitalAdmin = user?.role === "HOSPITAL_ADMIN";

  // Upload state
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [summary, setSummary] = useState(null);

  // Documents list state
  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [docsError, setDocsError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  const refreshDocuments = useCallback(async () => {
    try {
      setLoadingDocs(true);
      setDocsError("");
      const docs = await getUploadedDocuments();
      setDocuments(Array.isArray(docs) ? docs : []);
    } catch (err) {
      setDocsError(err.message || "Failed to load documents.");
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    if (!isHospitalAdmin) return;
    refreshDocuments();
  }, [isHospitalAdmin, refreshDocuments]);

  function resetUploadState() {
    setValidationError("");
    setUploadError("");
    setSummary(null);
  }

  function acceptFile(selected) {
    resetUploadState();
    const err = validateFile(selected);
    if (err) {
      setValidationError(err);
      setFile(null);
      return;
    }
    setFile(selected);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) acceptFile(dropped);
  }

  function handleDragOver(e) {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  }

  function handleDragLeave(e) {
    e.preventDefault();
    setIsDragging(false);
  }

  function handleBrowse(e) {
    const selected = e.target.files?.[0];
    if (selected) acceptFile(selected);
    e.target.value = "";
  }

  function handleRemoveFile() {
    setFile(null);
    resetUploadState();
  }

  async function handleUpload() {
    if (!file || isUploading) return;
    resetUploadState();
    setIsUploading(true);
    try {
      const documents = await uploadHospitalPdf(file);
      const derived = summarizeIngestResponse(documents);
      if (!derived) {
        setUploadError("Upload succeeded but no documents were returned.");
        setFile(null);
        return;
      }
      setSummary(derived);
      setFile(null);
      refreshDocuments();
    } catch (err) {
      setUploadError(err.message || "Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDelete(documentId) {
    if (deletingId) return;
    setDeleteError("");
    setDeletingId(documentId);
    try {
      await deleteUploadedDocument(documentId);
      setDocuments((prev) =>
        prev.filter((d) => d.documentId !== documentId)
      );
      setConfirmDeleteId(null);
    } catch (err) {
      setDeleteError(err.message || "Failed to delete document.");
    } finally {
      setDeletingId(null);
    }
  }

  if (!isHospitalAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-destructive" />
          <h1 className="mt-4 text-lg font-semibold text-destructive">
            Access denied
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Only hospital administrators can manage the AI knowledge base.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand-soft/40 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-soft-foreground">
          <Sparkles className="h-3.5 w-3.5" />
          AI Knowledge Base
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
          Upload Hospital Documents
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Upload hospital policy PDFs (OPD timings, fees, visiting hours,
          admission procedures, etc.). The AI Assistant answers patient and
          staff questions using these documents.
        </p>
      </div>

      {/* Info banner */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-4">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        <div className="text-xs leading-5 text-muted-foreground">
          <span className="font-semibold text-foreground">Important:</span>{" "}
          Upload only synthetic, patient-facing hospital policy documents. Do
          not upload real patient records, confidential internal documents, or
          sensitive medical information.
        </div>
      </div>

      {/* Success summary */}
      {summary && (
        <div className="mb-6 overflow-hidden rounded-2xl border border-brand/30 bg-brand-soft/30">
          <div className="flex items-start gap-3 p-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-foreground">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold text-foreground">
                Document ingested successfully
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                The AI Assistant can now answer questions from this document.
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    File
                  </dt>
                  <dd className="mt-0.5 truncate text-xs font-medium text-foreground">
                    {summary.fileName || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Pages
                  </dt>
                  <dd className="mt-0.5 text-xs font-medium text-foreground">
                    {summary.pageCount ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Chunks stored
                  </dt>
                  <dd className="mt-0.5 text-xs font-medium text-foreground">
                    {summary.chunkCount}
                  </dd>
                </div>
              </dl>
              <Button
                asChild
                size="sm"
                className="mt-4 bg-brand text-brand-foreground hover:bg-brand/90"
              >
                <Link href="/portal/ai-chat">
                  Test with AI Assistant
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Upload card */}
      <div className="rounded-2xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4 sm:px-6">
          <h2 className="text-base font-semibold tracking-tight">
            Upload PDF
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Max 5 MB · PDF only · Backend extracts, chunks, and embeds
          </p>
        </div>
        <div className="p-5 sm:p-6">
          {!file && (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => inputRef.current?.click()}
              className={cn(
                "relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors",
                isDragging
                  ? "border-brand bg-brand-soft/40"
                  : "border-border bg-muted/20 hover:border-brand/40 hover:bg-hover/40"
              )}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
            >
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleBrowse}
                className="hidden"
              />
              <div
                className={cn(
                  "flex h-14 w-14 items-center justify-center rounded-2xl transition-colors",
                  isDragging
                    ? "bg-brand text-brand-foreground"
                    : "bg-brand-soft text-brand-soft-foreground"
                )}
              >
                <FileUp className="h-6 w-6" />
              </div>
              <p className="mt-4 text-sm font-semibold text-foreground">
                {isDragging
                  ? "Drop the PDF here"
                  : "Drag and drop your PDF here"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                or click to browse files
              </p>
              <p className="mt-3 text-[11px] text-muted-foreground">
                PDF only · Max 5 MB
              </p>
            </div>
          )}

          {file && (
            <div className="rounded-xl border border-border bg-background p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-soft-foreground">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {file.name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatFileSize(file.size)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveFile}
                  disabled={isUploading}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                  aria-label="Remove file"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {validationError && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {uploadError && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          {file && (
            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={handleRemoveFile}
                disabled={isUploading}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleUpload}
                disabled={isUploading}
                className="w-full bg-brand text-brand-foreground hover:bg-brand/90 sm:w-auto"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Upload and ingest
                  </>
                )}
              </Button>
            </div>
          )}

          {isUploading && (
            <p className="mt-3 text-center text-xs text-muted-foreground sm:text-right">
              Extracting text, generating embeddings, and storing in vector
              database. This may take a moment.
            </p>
          )}
        </div>
      </div>

      {/* Documents list — NEW SECTION */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold tracking-tight">
              Uploaded documents
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {loadingDocs
                ? "Loading..."
                : `${documents.length} document${
                    documents.length !== 1 ? "s" : ""
                  } in the knowledge base`}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refreshDocuments}
            disabled={loadingDocs}
          >
            <RefreshCw
              className={cn(
                "mr-1.5 h-3.5 w-3.5",
                loadingDocs && "animate-spin"
              )}
            />
            Refresh
          </Button>
        </div>

        {deleteError && (
          <div className="mx-5 mt-4 flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-xs text-destructive sm:mx-6">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{deleteError}</span>
          </div>
        )}

        {docsError && (
          <div className="mx-5 mt-4 flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-xs text-destructive sm:mx-6">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <div className="flex-1">
              {docsError}
              <button
                type="button"
                onClick={refreshDocuments}
                className="ml-2 font-semibold underline"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {loadingDocs && documents.length === 0 && (
          <div className="space-y-2 p-4 sm:p-6">
            {[0, 1].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        )}

        {!loadingDocs && documents.length === 0 && !docsError && (
          <div className="px-5 py-12 text-center sm:px-6">
            <Database className="mx-auto h-10 w-10 text-muted-foreground/40" />
            <p className="mt-3 text-sm font-medium">No documents yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Upload your first PDF above to populate the knowledge base.
            </p>
          </div>
        )}

        {documents.length > 0 && (
          <ul className="divide-y divide-border">
            {documents.map((doc) => {
              const isConfirming = confirmDeleteId === doc.documentId;
              const isDeleting = deletingId === doc.documentId;

              return (
                <li
                  key={doc.documentId}
                  className="flex items-center gap-3 px-5 py-3.5 sm:px-6"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-soft-foreground">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {doc.fileName || "Untitled"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {doc.totalChunks} chunk
                      {doc.totalChunks !== 1 ? "s" : ""}
                    </p>
                  </div>

                  {isConfirming ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmDeleteId(null)}
                        disabled={isDeleting}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(doc.documentId)}
                        disabled={isDeleting}
                      >
                        {isDeleting ? (
                          <>
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            Deleting...
                          </>
                        ) : (
                          "Delete"
                        )}
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(doc.documentId)}
                      disabled={!!deletingId}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                      aria-label={`Delete ${doc.fileName}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}