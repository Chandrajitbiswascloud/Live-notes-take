// =============================================================================
// @framenotes/types – Notes Domain Schemas
// Defines the core data structures for video frame capture, note sections,
// and the parent Note entity.
// =============================================================================

import { z } from "zod";

// -----------------------------------------------------------------------------
// Enums
// -----------------------------------------------------------------------------

/** The format / type of content within a note section. */
export const NoteSectionKindSchema = z.enum([
  "text",
  "markdown",
  "checklist",
  "code",
  "ai_summary",
  "transcript",
  "ocr",
]);
export type NoteSectionKind = z.infer<typeof NoteSectionKindSchema>;

/** Visibility / sharing level for a note. */
export const NoteVisibilitySchema = z.enum([
  "private",
  "shared",
  "public",
]);
export type NoteVisibility = z.infer<typeof NoteVisibilitySchema>;

/** Status of a note in its lifecycle. */
export const NoteStatusSchema = z.enum([
  "draft",
  "active",
  "archived",
  "deleted",
]);
export type NoteStatus = z.infer<typeof NoteStatusSchema>;

/** Image format for captured frames. */
export const FrameFormatSchema = z.enum(["png", "jpeg", "webp"]);
export type FrameFormat = z.infer<typeof FrameFormatSchema>;

// -----------------------------------------------------------------------------
// Captured Frame
// -----------------------------------------------------------------------------

/**
 * A single video frame captured by the Chrome extension.
 * Contains the image data reference, the timestamp within the video,
 * and metadata about the source video.
 */
export const CapturedFrameSchema = z.object({
  /** Unique identifier for this captured frame. */
  id: z.string().uuid(),

  /** ID of the note this frame belongs to. */
  noteId: z.string().uuid(),

  /** ID of the user who captured the frame. */
  userId: z.string().uuid(),

  /** URL of the source video (YouTube, Vimeo, etc.). */
  videoUrl: z.string().url().max(2048),

  /** Title of the video at capture time. */
  videoTitle: z.string().max(500).optional(),

  /** Timestamp within the video in seconds (fractional). */
  timestampSeconds: z
    .number()
    .nonnegative()
    .describe("Playback position in seconds when the frame was captured"),

  /** Human-readable timestamp string (e.g. "01:23:45"). */
  timestampFormatted: z
    .string()
    .regex(/^\d{2,}:\d{2}(:\d{2})?(\.\d{1,3})?$/, "Expected HH:MM:SS or MM:SS format")
    .optional(),

  /** Persistent URL to the stored frame image (S3 / object storage). */
  imageUrl: z.string().url().max(2048),

  /** Storage key / path within the object store bucket. */
  storageKey: z.string().min(1).max(1024),

  /** Image format. */
  format: FrameFormatSchema.default("png"),

  /** Image width in pixels. */
  width: z.number().int().positive().optional(),

  /** Image height in pixels. */
  height: z.number().int().positive().optional(),

  /** File size in bytes. */
  fileSizeBytes: z.number().int().nonnegative().optional(),

  /** Optional user-supplied caption / alt text for the frame. */
  caption: z.string().max(1000).optional(),

  /** Sort order within the note (lower = earlier). */
  order: z.number().int().nonnegative().default(0),

  /** AI-generated description of the frame contents. */
  aiDescription: z.string().max(5000).optional(),

  /** OCR text extracted from the frame. */
  ocrText: z.string().max(10000).optional(),

  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type CapturedFrame = z.infer<typeof CapturedFrameSchema>;

/** Schema for creating a new captured frame (server generates id, timestamps). */
export const CreateCapturedFrameSchema = CapturedFrameSchema.omit({
  id: true,
  imageUrl: true,
  storageKey: true,
  aiDescription: true,
  ocrText: true,
  createdAt: true,
  updatedAt: true,
});
export type CreateCapturedFrame = z.infer<typeof CreateCapturedFrameSchema>;

// -----------------------------------------------------------------------------
// Note Section
// -----------------------------------------------------------------------------

/** A single content block within a note (text, code, AI summary, etc.). */
export const NoteSectionSchema = z.object({
  /** Unique identifier for this section. */
  id: z.string().uuid(),

  /** ID of the parent note. */
  noteId: z.string().uuid(),

  /** The kind of content in this section. */
  kind: NoteSectionKindSchema,

  /** Section heading / label (optional). */
  heading: z.string().max(300).optional(),

  /** The main body content of this section. */
  body: z.string().max(100_000),

  /** Sort order within the note (lower = earlier). */
  order: z.number().int().nonnegative().default(0),

  /**
   * Optional reference to a captured frame that this section annotates.
   * When set, the section is visually anchored to that frame.
   */
  frameId: z.string().uuid().optional(),

  /** Programming language hint (only meaningful when kind = "code"). */
  language: z.string().max(50).optional(),

  /** Checklist items (only meaningful when kind = "checklist"). */
  checklistItems: z
    .array(
      z.object({
        text: z.string().max(1000),
        checked: z.boolean().default(false),
      })
    )
    .optional(),

  /** Whether this section was generated by AI. */
  isAiGenerated: z.boolean().default(false),

  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type NoteSection = z.infer<typeof NoteSectionSchema>;

/** Schema for creating a new note section. */
export const CreateNoteSectionSchema = NoteSectionSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type CreateNoteSection = z.infer<typeof CreateNoteSectionSchema>;

/** Schema for updating an existing note section (all fields optional). */
export const UpdateNoteSectionSchema = CreateNoteSectionSchema.partial();
export type UpdateNoteSection = z.infer<typeof UpdateNoteSectionSchema>;

// -----------------------------------------------------------------------------
// Note
// -----------------------------------------------------------------------------

/** A user's note, typically associated with a video. */
export const NoteSchema = z.object({
  /** Unique identifier. */
  id: z.string().uuid(),

  /** Owner user ID. */
  userId: z.string().uuid(),

  /** Note title. */
  title: z.string().min(1).max(500),

  /** Optional short description or subtitle. */
  description: z.string().max(2000).optional(),

  /** URL of the source video this note is about. */
  videoUrl: z.string().url().max(2048).optional(),

  /** Cached video title from the source. */
  videoTitle: z.string().max(500).optional(),

  /** Duration of the source video in seconds. */
  videoDurationSeconds: z.number().nonnegative().optional(),

  /** Thumbnail URL for the video. */
  videoThumbnailUrl: z.string().url().max(2048).optional(),

  /** Platform identifier (e.g. "youtube", "vimeo", "html5"). */
  videoPlatform: z.string().max(50).optional(),

  /** Current lifecycle status. */
  status: NoteStatusSchema.default("active"),

  /** Visibility / sharing level. */
  visibility: NoteVisibilitySchema.default("private"),

  /** User-applied tags for organisation. */
  tags: z.array(z.string().min(1).max(100)).max(30).default([]),

  /** Optional folder / collection ID for hierarchical organisation. */
  folderId: z.string().uuid().optional(),

  /** Whether the note is pinned to the top of the list. */
  isPinned: z.boolean().default(false),

  /** Whether the note is marked as a favourite. */
  isFavourite: z.boolean().default(false),

  /** Colour label (hex code) for visual categorisation. */
  colour: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Must be a valid hex colour (e.g. #FF5733)")
    .optional(),

  /** Inline sections (populated on detail views). */
  sections: z.array(NoteSectionSchema).optional(),

  /** Inline captured frames (populated on detail views). */
  frames: z.array(CapturedFrameSchema).optional(),

  /** Number of captured frames (always available, even in list views). */
  frameCount: z.number().int().nonnegative().default(0),

  /** Number of sections. */
  sectionCount: z.number().int().nonnegative().default(0),

  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type Note = z.infer<typeof NoteSchema>;

/** Schema for creating a new note. */
export const CreateNoteSchema = NoteSchema.omit({
  id: true,
  sections: true,
  frames: true,
  frameCount: true,
  sectionCount: true,
  createdAt: true,
  updatedAt: true,
});
export type CreateNote = z.infer<typeof CreateNoteSchema>;

/** Schema for updating an existing note (all mutable fields optional). */
export const UpdateNoteSchema = CreateNoteSchema.partial().omit({
  userId: true,
});
export type UpdateNote = z.infer<typeof UpdateNoteSchema>;

// -----------------------------------------------------------------------------
// Pagination & Filtering helpers for notes
// -----------------------------------------------------------------------------

/** Query parameters for listing notes. */
export const NoteListQuerySchema = z.object({
  /** Page number (1-based). */
  page: z.coerce.number().int().positive().default(1),

  /** Items per page. */
  limit: z.coerce.number().int().positive().max(100).default(20),

  /** Filter by status. */
  status: NoteStatusSchema.optional(),

  /** Filter by visibility. */
  visibility: NoteVisibilitySchema.optional(),

  /** Filter by tag (exact match). */
  tag: z.string().optional(),

  /** Full-text search query. */
  search: z.string().max(200).optional(),

  /** Sort field. */
  sortBy: z.enum(["createdAt", "updatedAt", "title"]).default("updatedAt"),

  /** Sort direction. */
  sortOrder: z.enum(["asc", "desc"]).default("desc"),

  /** Filter to a specific folder. */
  folderId: z.string().uuid().optional(),

  /** Only pinned notes. */
  isPinned: z.coerce.boolean().optional(),

  /** Only favourites. */
  isFavourite: z.coerce.boolean().optional(),
});
export type NoteListQuery = z.infer<typeof NoteListQuerySchema>;

/** Paginated response wrapper. */
export const PaginatedResponseSchema = <T extends z.ZodType>(itemSchema: T) =>
  z.object({
    items: z.array(itemSchema),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    totalPages: z.number().int().nonnegative(),
    hasNextPage: z.boolean(),
    hasPreviousPage: z.boolean(),
  });
