// =============================================================================
// @framenotes/types – AI Job & Frame Upload Schemas
// Defines background job tracking for AI processing (summarisation, OCR,
// transcription) and the frame upload pipeline.
// =============================================================================

import { z } from "zod";

// -----------------------------------------------------------------------------
// Enums
// -----------------------------------------------------------------------------

/** Overall status of a background job. */
export const JobStatusSchema = z.enum([
  /** Job has been created but not yet picked up by a worker. */
  "pending",
  /** Job is currently being processed. */
  "running",
  /** Job completed successfully. */
  "completed",
  /** Job failed after exhausting all retry attempts. */
  "failed",
  /** Job was cancelled by the user or system. */
  "cancelled",
  /** Job is waiting to be retried after a transient failure. */
  "retrying",
]);
export type JobStatus = z.infer<typeof JobStatusSchema>;

/** The kind of AI task to perform. */
export const AIJobTypeSchema = z.enum([
  /** Generate a concise summary of one or more note sections. */
  "summarise_note",
  /** Extract text from a captured frame via OCR. */
  "ocr_frame",
  /** Describe the visual contents of a captured frame. */
  "describe_frame",
  /** Transcribe audio from a video segment. */
  "transcribe_segment",
  /** Generate tags / keywords for a note. */
  "auto_tag",
  /** Generate flashcards or quiz questions from note content. */
  "generate_flashcards",
  /** Translate note content to another language. */
  "translate",
]);
export type AIJobType = z.infer<typeof AIJobTypeSchema>;

/** AI provider used to execute the job. */
export const AIProviderSchema = z.enum(["openai", "gemini"]);
export type AIProvider = z.infer<typeof AIProviderSchema>;

/** Priority level for job scheduling. */
export const JobPrioritySchema = z.enum(["low", "normal", "high", "critical"]);
export type JobPriority = z.infer<typeof JobPrioritySchema>;

// -----------------------------------------------------------------------------
// AI Job
// -----------------------------------------------------------------------------

/** A tracked background AI processing job. */
export const AIJobSchema = z.object({
  /** Unique job identifier. */
  id: z.string().uuid(),

  /** ID of the user who owns / triggered this job. */
  userId: z.string().uuid(),

  /** The type of AI task. */
  type: AIJobTypeSchema,

  /** Current status. */
  status: JobStatusSchema.default("pending"),

  /** Scheduling priority. */
  priority: JobPrioritySchema.default("normal"),

  /** Which AI provider is / was used. */
  provider: AIProviderSchema.optional(),

  /** The specific model identifier used (e.g. "gpt-4o", "gemini-2.0-flash"). */
  model: z.string().max(100).optional(),

  /**
   * Arbitrary input payload for the job. Structure depends on `type`.
   * Validated further by each job handler at runtime.
   */
  input: z.record(z.string(), z.unknown()),

  /**
   * Result payload written by the worker on completion.
   * Structure depends on `type`.
   */
  output: z.record(z.string(), z.unknown()).optional(),

  /** Related note ID (if applicable). */
  noteId: z.string().uuid().optional(),

  /** Related frame ID (if applicable). */
  frameId: z.string().uuid().optional(),

  /** Human-readable error message on failure. */
  errorMessage: z.string().max(5000).optional(),

  /** Machine-readable error code. */
  errorCode: z.string().max(100).optional(),

  /** Number of attempts made so far. */
  attempts: z.number().int().nonnegative().default(0),

  /** Maximum number of retry attempts before giving up. */
  maxAttempts: z.number().int().positive().default(3),

  /** Percentage progress (0–100) for long-running jobs. */
  progress: z.number().min(0).max(100).default(0),

  /** Token usage tracking (input tokens consumed). */
  inputTokens: z.number().int().nonnegative().optional(),

  /** Token usage tracking (output tokens consumed). */
  outputTokens: z.number().int().nonnegative().optional(),

  /** Wall-clock processing duration in milliseconds. */
  durationMs: z.number().int().nonnegative().optional(),

  /** When the job was first picked up by a worker. */
  startedAt: z.coerce.date().optional(),

  /** When the job reached a terminal state (completed / failed / cancelled). */
  finishedAt: z.coerce.date().optional(),

  /** Scheduled execution time (for delayed jobs). */
  scheduledFor: z.coerce.date().optional(),

  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type AIJob = z.infer<typeof AIJobSchema>;

/** Schema for creating a new AI job. */
export const CreateAIJobSchema = AIJobSchema.omit({
  id: true,
  status: true,
  provider: true,
  model: true,
  output: true,
  errorMessage: true,
  errorCode: true,
  attempts: true,
  progress: true,
  inputTokens: true,
  outputTokens: true,
  durationMs: true,
  startedAt: true,
  finishedAt: true,
  createdAt: true,
  updatedAt: true,
});
export type CreateAIJob = z.infer<typeof CreateAIJobSchema>;

// -----------------------------------------------------------------------------
// Frame Upload
// -----------------------------------------------------------------------------

/** Status of a frame upload through the ingest pipeline. */
export const FrameUploadStatusSchema = z.enum([
  /** Upload initiated, presigned URL issued. */
  "initiated",
  /** File has been received by the server / storage. */
  "uploaded",
  /** Server is processing the file (resizing, format conversion). */
  "processing",
  /** Upload fully processed and ready for use. */
  "ready",
  /** Upload failed validation or processing. */
  "failed",
]);
export type FrameUploadStatus = z.infer<typeof FrameUploadStatusSchema>;

/** Tracks a frame image upload from initiation through processing. */
export const FrameUploadSchema = z.object({
  /** Unique upload identifier. */
  id: z.string().uuid(),

  /** ID of the uploading user. */
  userId: z.string().uuid(),

  /** Target note ID (the note this frame will be attached to). */
  noteId: z.string().uuid(),

  /** Current upload pipeline status. */
  status: FrameUploadStatusSchema.default("initiated"),

  /** Original filename from the client. */
  originalFilename: z.string().max(500).optional(),

  /** MIME type of the uploaded file. */
  mimeType: z
    .string()
    .regex(
      /^image\/(png|jpeg|webp)$/,
      "Only image/png, image/jpeg, and image/webp are accepted"
    ),

  /** File size in bytes. */
  fileSizeBytes: z.number().int().positive().max(52_428_800, "Maximum file size is 50 MB"),

  /** Storage key where the raw upload is stored. */
  rawStorageKey: z.string().min(1).max(1024).optional(),

  /** Storage key for the processed / optimised image. */
  processedStorageKey: z.string().min(1).max(1024).optional(),

  /** Presigned upload URL (short-lived, only present in initiation response). */
  presignedUploadUrl: z.string().url().max(4096).optional(),

  /** Expiry time for the presigned URL. */
  presignedUrlExpiresAt: z.coerce.date().optional(),

  /** Timestamp of the frame within the source video (seconds). */
  videoTimestampSeconds: z.number().nonnegative().optional(),

  /** Source video URL. */
  videoUrl: z.string().url().max(2048).optional(),

  /** CapturedFrame ID created after successful processing. */
  resultFrameId: z.string().uuid().optional(),

  /** Error message if the upload failed. */
  errorMessage: z.string().max(2000).optional(),

  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type FrameUpload = z.infer<typeof FrameUploadSchema>;

/** Schema for initiating a new frame upload (client request). */
export const InitiateFrameUploadSchema = z.object({
  /** Target note ID. */
  noteId: z.string().uuid(),

  /** MIME type of the file to be uploaded. */
  mimeType: z
    .string()
    .regex(
      /^image\/(png|jpeg|webp)$/,
      "Only image/png, image/jpeg, and image/webp are accepted"
    ),

  /** File size in bytes (for server-side validation before issuing presigned URL). */
  fileSizeBytes: z.number().int().positive().max(52_428_800, "Maximum file size is 50 MB"),

  /** Original filename. */
  originalFilename: z.string().max(500).optional(),

  /** Timestamp within the source video. */
  videoTimestampSeconds: z.number().nonnegative().optional(),

  /** Source video URL. */
  videoUrl: z.string().url().max(2048).optional(),
});
export type InitiateFrameUpload = z.infer<typeof InitiateFrameUploadSchema>;

/** Response after successfully initiating a frame upload. */
export const FrameUploadInitiationResponseSchema = z.object({
  /** Upload ID to track progress. */
  uploadId: z.string().uuid(),

  /** Presigned URL to PUT the file to. */
  presignedUploadUrl: z.string().url(),

  /** Presigned URL expiry. */
  expiresAt: z.coerce.date(),

  /** Storage key the client should use. */
  storageKey: z.string(),
});
export type FrameUploadInitiationResponse = z.infer<
  typeof FrameUploadInitiationResponseSchema
>;

// -----------------------------------------------------------------------------
// Job List Query
// -----------------------------------------------------------------------------

/** Query parameters for listing AI jobs. */
export const JobListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: JobStatusSchema.optional(),
  type: AIJobTypeSchema.optional(),
  noteId: z.string().uuid().optional(),
  sortBy: z.enum(["createdAt", "updatedAt", "priority"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type JobListQuery = z.infer<typeof JobListQuerySchema>;
