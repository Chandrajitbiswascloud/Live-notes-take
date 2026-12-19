// =============================================================================
// @framenotes/types – Chrome Extension Message Schemas
// Defines all chrome.runtime message types exchanged between the extension's
// content script, background service worker, popup, and side panel.
// Every message has a discriminated `type` field for safe dispatch.
// =============================================================================

import { z } from "zod";

// -----------------------------------------------------------------------------
// Base message envelope
// -----------------------------------------------------------------------------

/**
 * Direction of the message within the extension architecture.
 * Helps routers decide who should handle a message.
 */
export const MessageDirectionSchema = z.enum([
  /** Content script → background service worker. */
  "content_to_background",
  /** Background → content script. */
  "background_to_content",
  /** Popup → background. */
  "popup_to_background",
  /** Background → popup. */
  "background_to_popup",
  /** Side panel → background. */
  "panel_to_background",
  /** Background → side panel. */
  "background_to_panel",
]);
export type MessageDirection = z.infer<typeof MessageDirectionSchema>;

// -----------------------------------------------------------------------------
// Video State
// -----------------------------------------------------------------------------

/** Request the current state of the video on the active tab. */
export const GetVideoStateMessageSchema = z.object({
  type: z.literal("GET_VIDEO_STATE"),
});
export type GetVideoStateMessage = z.infer<typeof GetVideoStateMessageSchema>;

/** Response payload describing the video element's current state. */
export const VideoStateResponseSchema = z.object({
  type: z.literal("VIDEO_STATE"),

  /** Whether a supported video element was found on the page. */
  found: z.boolean(),

  /** URL of the page containing the video. */
  pageUrl: z.string().url().max(2048).optional(),

  /** Title of the page / video. */
  pageTitle: z.string().max(500).optional(),

  /** Current playback position in seconds. */
  currentTime: z.number().nonnegative().optional(),

  /** Total duration of the video in seconds. */
  duration: z.number().nonnegative().optional(),

  /** Whether the video is currently playing. */
  isPlaying: z.boolean().optional(),

  /** Whether the video is muted. */
  isMuted: z.boolean().optional(),

  /** Current volume level (0.0 – 1.0). */
  volume: z.number().min(0).max(1).optional(),

  /** Current playback rate (1.0 = normal speed). */
  playbackRate: z.number().positive().optional(),

  /** Whether the video is in fullscreen mode. */
  isFullscreen: z.boolean().optional(),

  /** Natural width of the video in pixels. */
  videoWidth: z.number().int().positive().optional(),

  /** Natural height of the video in pixels. */
  videoHeight: z.number().int().positive().optional(),

  /** Detected platform ("youtube" | "vimeo" | "html5" | "unknown"). */
  platform: z.string().max(50).optional(),

  /** Video ID on the platform (e.g. YouTube video ID). */
  platformVideoId: z.string().max(200).optional(),
});
export type VideoStateResponse = z.infer<typeof VideoStateResponseSchema>;

// -----------------------------------------------------------------------------
// Capture Frame
// -----------------------------------------------------------------------------

/** Request to capture the current video frame. */
export const CaptureFrameMessageSchema = z.object({
  type: z.literal("CAPTURE_FRAME"),

  /** Desired output format. */
  format: z.enum(["png", "jpeg", "webp"]).default("png"),

  /** JPEG/WebP quality (0.0 – 1.0). Ignored for PNG. */
  quality: z.number().min(0).max(1).default(0.92),

  /** Optional maximum width for the captured image (maintains aspect ratio). */
  maxWidth: z.number().int().positive().optional(),

  /** Optional maximum height for the captured image (maintains aspect ratio). */
  maxHeight: z.number().int().positive().optional(),
});
export type CaptureFrameMessage = z.infer<typeof CaptureFrameMessageSchema>;

/** Result of a frame capture operation. */
export const CaptureFrameResponseSchema = z.object({
  type: z.literal("FRAME_CAPTURED"),

  /** Whether the capture was successful. */
  success: z.boolean(),

  /** Base64-encoded image data (data URL). */
  dataUrl: z.string().optional(),

  /** MIME type of the captured image. */
  mimeType: z.string().optional(),

  /** File size of the captured image in bytes. */
  fileSizeBytes: z.number().int().nonnegative().optional(),

  /** Width of the captured image in pixels. */
  width: z.number().int().positive().optional(),

  /** Height of the captured image in pixels. */
  height: z.number().int().positive().optional(),

  /** Video timestamp when the frame was captured (seconds). */
  timestampSeconds: z.number().nonnegative().optional(),

  /** Formatted timestamp string. */
  timestampFormatted: z.string().optional(),

  /** Source video URL. */
  videoUrl: z.string().url().max(2048).optional(),

  /** Source video title. */
  videoTitle: z.string().max(500).optional(),

  /** Error message if capture failed. */
  error: z.string().max(1000).optional(),
});
export type CaptureFrameResponse = z.infer<typeof CaptureFrameResponseSchema>;

// -----------------------------------------------------------------------------
// Seek Video
// -----------------------------------------------------------------------------

/** Request to seek the video to a specific timestamp. */
export const SeekVideoMessageSchema = z.object({
  type: z.literal("SEEK_VIDEO"),

  /** Target timestamp in seconds. */
  timestampSeconds: z.number().nonnegative(),
});
export type SeekVideoMessage = z.infer<typeof SeekVideoMessageSchema>;

/** Response after a seek operation. */
export const SeekVideoResponseSchema = z.object({
  type: z.literal("VIDEO_SEEKED"),

  /** Whether the seek was successful. */
  success: z.boolean(),

  /** Actual position after seeking (may differ slightly). */
  currentTime: z.number().nonnegative().optional(),

  /** Error message if seek failed. */
  error: z.string().max(1000).optional(),
});
export type SeekVideoResponse = z.infer<typeof SeekVideoResponseSchema>;

// -----------------------------------------------------------------------------
// Play / Pause
// -----------------------------------------------------------------------------

/** Request to play or pause the video. */
export const PlayPauseMessageSchema = z.object({
  type: z.literal("PLAY_PAUSE"),

  /** Desired state. If omitted, toggle current state. */
  action: z.enum(["play", "pause", "toggle"]).default("toggle"),
});
export type PlayPauseMessage = z.infer<typeof PlayPauseMessageSchema>;

/** Response after play/pause action. */
export const PlayPauseResponseSchema = z.object({
  type: z.literal("PLAY_PAUSE_RESULT"),
  success: z.boolean(),
  isPlaying: z.boolean().optional(),
  error: z.string().max(1000).optional(),
});
export type PlayPauseResponse = z.infer<typeof PlayPauseResponseSchema>;

// -----------------------------------------------------------------------------
// Set Playback Rate
// -----------------------------------------------------------------------------

/** Request to change the video playback speed. */
export const SetPlaybackRateMessageSchema = z.object({
  type: z.literal("SET_PLAYBACK_RATE"),

  /** Desired playback rate (e.g. 0.5, 1.0, 1.5, 2.0). */
  rate: z.number().positive().min(0.25).max(16),
});
export type SetPlaybackRateMessage = z.infer<typeof SetPlaybackRateMessageSchema>;

/** Response after changing playback rate. */
export const SetPlaybackRateResponseSchema = z.object({
  type: z.literal("PLAYBACK_RATE_SET"),
  success: z.boolean(),
  rate: z.number().positive().optional(),
  error: z.string().max(1000).optional(),
});
export type SetPlaybackRateResponse = z.infer<typeof SetPlaybackRateResponseSchema>;

// -----------------------------------------------------------------------------
// Set Volume
// -----------------------------------------------------------------------------

/** Request to change the video volume. */
export const SetVolumeMessageSchema = z.object({
  type: z.literal("SET_VOLUME"),

  /** Desired volume level (0.0 = muted, 1.0 = max). */
  volume: z.number().min(0).max(1),

  /** Whether to mute/unmute (overrides volume if set). */
  mute: z.boolean().optional(),
});
export type SetVolumeMessage = z.infer<typeof SetVolumeMessageSchema>;

/** Response after changing volume. */
export const SetVolumeResponseSchema = z.object({
  type: z.literal("VOLUME_SET"),
  success: z.boolean(),
  volume: z.number().min(0).max(1).optional(),
  isMuted: z.boolean().optional(),
  error: z.string().max(1000).optional(),
});
export type SetVolumeResponse = z.infer<typeof SetVolumeResponseSchema>;

// -----------------------------------------------------------------------------
// Toggle Fullscreen
// -----------------------------------------------------------------------------

/** Request to enter or exit fullscreen mode. */
export const ToggleFullscreenMessageSchema = z.object({
  type: z.literal("TOGGLE_FULLSCREEN"),
  action: z.enum(["enter", "exit", "toggle"]).default("toggle"),
});
export type ToggleFullscreenMessage = z.infer<typeof ToggleFullscreenMessageSchema>;

/** Response after toggling fullscreen. */
export const ToggleFullscreenResponseSchema = z.object({
  type: z.literal("FULLSCREEN_TOGGLED"),
  success: z.boolean(),
  isFullscreen: z.boolean().optional(),
  error: z.string().max(1000).optional(),
});
export type ToggleFullscreenResponse = z.infer<typeof ToggleFullscreenResponseSchema>;

// -----------------------------------------------------------------------------
// Auth Status (extension ↔ background)
// -----------------------------------------------------------------------------

/** Request the current authentication status from the background worker. */
export const GetAuthStatusMessageSchema = z.object({
  type: z.literal("GET_AUTH_STATUS"),
});
export type GetAuthStatusMessage = z.infer<typeof GetAuthStatusMessageSchema>;

/** Current authentication status response. */
export const AuthStatusResponseSchema = z.object({
  type: z.literal("AUTH_STATUS"),

  /** Whether the user is currently authenticated. */
  isAuthenticated: z.boolean(),

  /** The authenticated user's ID. */
  userId: z.string().uuid().optional(),

  /** The authenticated user's email. */
  email: z.string().email().optional(),

  /** The authenticated user's display name. */
  displayName: z.string().optional(),

  /** The user's current plan slug. */
  planSlug: z.string().optional(),

  /** Access token expiry (ISO 8601). */
  tokenExpiresAt: z.string().datetime().optional(),
});
export type AuthStatusResponse = z.infer<typeof AuthStatusResponseSchema>;

// -----------------------------------------------------------------------------
// Open Side Panel / Popup Navigation
// -----------------------------------------------------------------------------

/** Request to open the side panel for the current tab. */
export const OpenSidePanelMessageSchema = z.object({
  type: z.literal("OPEN_SIDE_PANEL"),

  /** Optional: navigate the panel to a specific note. */
  noteId: z.string().uuid().optional(),
});
export type OpenSidePanelMessage = z.infer<typeof OpenSidePanelMessageSchema>;

/** Notification that the side panel has opened. */
export const SidePanelOpenedResponseSchema = z.object({
  type: z.literal("SIDE_PANEL_OPENED"),
  success: z.boolean(),
  error: z.string().max(1000).optional(),
});
export type SidePanelOpenedResponse = z.infer<typeof SidePanelOpenedResponseSchema>;

// -----------------------------------------------------------------------------
// Save Note (from extension context)
// -----------------------------------------------------------------------------

/** Request to save/sync a note from the extension to the server. */
export const SaveNoteMessageSchema = z.object({
  type: z.literal("SAVE_NOTE"),

  /** Note ID (if updating an existing note; omit for new). */
  noteId: z.string().uuid().optional(),

  /** Note title. */
  title: z.string().min(1).max(500),

  /** Video URL associated with this note. */
  videoUrl: z.string().url().max(2048).optional(),

  /** Video title. */
  videoTitle: z.string().max(500).optional(),

  /** Tags to apply. */
  tags: z.array(z.string().max(100)).max(30).optional(),
});
export type SaveNoteMessage = z.infer<typeof SaveNoteMessageSchema>;

/** Response after saving a note. */
export const SaveNoteResponseSchema = z.object({
  type: z.literal("NOTE_SAVED"),
  success: z.boolean(),
  noteId: z.string().uuid().optional(),
  error: z.string().max(1000).optional(),
});
export type SaveNoteResponse = z.infer<typeof SaveNoteResponseSchema>;

// -----------------------------------------------------------------------------
// Start / Stop AI Job (from extension)
// -----------------------------------------------------------------------------

/** Request to start an AI job from the extension UI. */
export const StartAIJobMessageSchema = z.object({
  type: z.literal("START_AI_JOB"),

  /** The type of AI task. */
  jobType: z.enum([
    "summarise_note",
    "ocr_frame",
    "describe_frame",
    "transcribe_segment",
    "auto_tag",
    "generate_flashcards",
    "translate",
  ]),

  /** Target note ID. */
  noteId: z.string().uuid().optional(),

  /** Target frame ID. */
  frameId: z.string().uuid().optional(),

  /** Additional parameters for the job. */
  params: z.record(z.string(), z.unknown()).optional(),
});
export type StartAIJobMessage = z.infer<typeof StartAIJobMessageSchema>;

/** Response after initiating an AI job. */
export const AIJobStartedResponseSchema = z.object({
  type: z.literal("AI_JOB_STARTED"),
  success: z.boolean(),
  jobId: z.string().uuid().optional(),
  error: z.string().max(1000).optional(),
});
export type AIJobStartedResponse = z.infer<typeof AIJobStartedResponseSchema>;

// -----------------------------------------------------------------------------
// Error Message (generic)
// -----------------------------------------------------------------------------

/** Generic error message returned by any handler. */
export const ErrorMessageSchema = z.object({
  type: z.literal("ERROR"),

  /** The original message type that caused the error. */
  originalType: z.string().max(100).optional(),

  /** Error code for programmatic handling. */
  code: z
    .enum([
      "VIDEO_NOT_FOUND",
      "CAPTURE_FAILED",
      "NOT_AUTHENTICATED",
      "PERMISSION_DENIED",
      "NETWORK_ERROR",
      "RATE_LIMITED",
      "INVALID_MESSAGE",
      "INTERNAL_ERROR",
      "QUOTA_EXCEEDED",
      "UNSUPPORTED_PLATFORM",
    ]),

  /** Human-readable error message. */
  message: z.string().max(2000),

  /** Additional error details. */
  details: z.record(z.string(), z.unknown()).optional(),
});
export type ErrorMessage = z.infer<typeof ErrorMessageSchema>;

// -----------------------------------------------------------------------------
// Tab Updated Notification
// -----------------------------------------------------------------------------

/** Notification sent from background to popup/panel when the active tab changes. */
export const TabUpdatedMessageSchema = z.object({
  type: z.literal("TAB_UPDATED"),

  /** The tab ID that was updated. */
  tabId: z.number().int().nonnegative(),

  /** The new URL of the tab. */
  url: z.string().url().max(2048).optional(),

  /** The new title of the tab. */
  title: z.string().max(500).optional(),

  /** Whether the tab now has a supported video. */
  hasVideo: z.boolean(),
});
export type TabUpdatedMessage = z.infer<typeof TabUpdatedMessageSchema>;

// -----------------------------------------------------------------------------
// Content Script Ready
// -----------------------------------------------------------------------------

/** Sent by the content script when it has initialised and is ready. */
export const ContentScriptReadyMessageSchema = z.object({
  type: z.literal("CONTENT_SCRIPT_READY"),

  /** The tab ID where the content script is running. */
  tabId: z.number().int().nonnegative().optional(),

  /** Whether a video element was detected on injection. */
  hasVideo: z.boolean(),

  /** The URL of the page. */
  pageUrl: z.string().url().max(2048),
});
export type ContentScriptReadyMessage = z.infer<typeof ContentScriptReadyMessageSchema>;

// -----------------------------------------------------------------------------
// Discriminated Union of All Messages
// -----------------------------------------------------------------------------

/**
 * Union of every possible message that can be sent via chrome.runtime.sendMessage.
 * Use this for type-safe message dispatching and handling.
 */
export const ExtensionMessageSchema = z.discriminatedUnion("type", [
  // Requests
  GetVideoStateMessageSchema,
  CaptureFrameMessageSchema,
  SeekVideoMessageSchema,
  PlayPauseMessageSchema,
  SetPlaybackRateMessageSchema,
  SetVolumeMessageSchema,
  ToggleFullscreenMessageSchema,
  GetAuthStatusMessageSchema,
  OpenSidePanelMessageSchema,
  SaveNoteMessageSchema,
  StartAIJobMessageSchema,

  // Responses / Notifications
  VideoStateResponseSchema,
  CaptureFrameResponseSchema,
  SeekVideoResponseSchema,
  PlayPauseResponseSchema,
  SetPlaybackRateResponseSchema,
  SetVolumeResponseSchema,
  ToggleFullscreenResponseSchema,
  AuthStatusResponseSchema,
  SidePanelOpenedResponseSchema,
  SaveNoteResponseSchema,
  AIJobStartedResponseSchema,
  ErrorMessageSchema,
  TabUpdatedMessageSchema,
  ContentScriptReadyMessageSchema,
]);
export type ExtensionMessage = z.infer<typeof ExtensionMessageSchema>;

/**
 * Convenience type map: extract the message payload for a given type literal.
 * Usage: `MessagePayload<"CAPTURE_FRAME">` → `CaptureFrameMessage`
 */
export type MessagePayload<T extends ExtensionMessage["type"]> = Extract<
  ExtensionMessage,
  { type: T }
>;
