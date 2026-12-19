// =============================================================================
// @framenotes/types – Public API
// Re-exports all schemas, types, and enums from every domain module.
// =============================================================================

// --------------- Notes ---------------
export {
  // Enums
  NoteSectionKindSchema,
  NoteVisibilitySchema,
  NoteStatusSchema,
  FrameFormatSchema,
  // Captured Frame
  CapturedFrameSchema,
  CreateCapturedFrameSchema,
  // Note Section
  NoteSectionSchema,
  CreateNoteSectionSchema,
  UpdateNoteSectionSchema,
  // Note
  NoteSchema,
  CreateNoteSchema,
  UpdateNoteSchema,
  // Query / Pagination
  NoteListQuerySchema,
  PaginatedResponseSchema,
} from "./notes.js";

export type {
  NoteSectionKind,
  NoteVisibility,
  NoteStatus,
  FrameFormat,
  CapturedFrame,
  CreateCapturedFrame,
  NoteSection,
  CreateNoteSection,
  UpdateNoteSection,
  Note,
  CreateNote,
  UpdateNote,
  NoteListQuery,
} from "./notes.js";

// --------------- Auth ---------------
export {
  // Enums
  UserRoleSchema,
  OAuthProviderSchema,
  AccountStatusSchema,
  // User
  UserSchema,
  UserPublicSchema,
  // Auth Requests
  RegisterRequestSchema,
  LoginRequestSchema,
  RefreshTokenRequestSchema,
  ForgotPasswordRequestSchema,
  ResetPasswordRequestSchema,
  ChangePasswordRequestSchema,
  // Auth Responses
  TokenPayloadSchema,
  AuthResponseSchema,
} from "./auth.js";

export type {
  UserRole,
  OAuthProvider,
  AccountStatus,
  User,
  UserPublic,
  RegisterRequest,
  LoginRequest,
  RefreshTokenRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  ChangePasswordRequest,
  TokenPayload,
  AuthResponse,
} from "./auth.js";

// --------------- Jobs ---------------
export {
  // Enums
  JobStatusSchema,
  AIJobTypeSchema,
  AIProviderSchema,
  JobPrioritySchema,
  FrameUploadStatusSchema,
  // AI Job
  AIJobSchema,
  CreateAIJobSchema,
  // Frame Upload
  FrameUploadSchema,
  InitiateFrameUploadSchema,
  FrameUploadInitiationResponseSchema,
  // Query
  JobListQuerySchema,
} from "./jobs.js";

export type {
  JobStatus,
  AIJobType,
  AIProvider,
  JobPriority,
  FrameUploadStatus,
  AIJob,
  CreateAIJob,
  FrameUpload,
  InitiateFrameUpload,
  FrameUploadInitiationResponse,
  JobListQuery,
} from "./jobs.js";

// --------------- Billing ---------------
export {
  // Enums
  BillingIntervalSchema,
  SubscriptionStatusSchema,
  UsageMetricSchema,
  InvoiceStatusSchema,
  // Plan
  PlanSchema,
  // Subscription
  SubscriptionSchema,
  // Usage
  UsageRecordSchema,
  UsageSummarySchema,
  // Invoice
  InvoiceSchema,
  // Checkout / Portal
  CreateCheckoutSessionRequestSchema,
  CheckoutSessionResponseSchema,
  CreatePortalSessionRequestSchema,
} from "./billing.js";

export type {
  BillingInterval,
  SubscriptionStatus,
  UsageMetric,
  InvoiceStatus,
  Plan,
  Subscription,
  UsageRecord,
  UsageSummary,
  Invoice,
  CreateCheckoutSessionRequest,
  CheckoutSessionResponse,
  CreatePortalSessionRequest,
} from "./billing.js";

// --------------- Chrome Extension Messages ---------------
export {
  // Direction
  MessageDirectionSchema,
  // Request Messages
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
  // Response Messages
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
  // Error & Notifications
  ErrorMessageSchema,
  TabUpdatedMessageSchema,
  ContentScriptReadyMessageSchema,
  // Union
  ExtensionMessageSchema,
} from "./messages.js";

export type {
  MessageDirection,
  GetVideoStateMessage,
  CaptureFrameMessage,
  CaptureFrameResponse,
  SeekVideoMessage,
  SeekVideoResponse,
  PlayPauseMessage,
  PlayPauseResponse,
  SetPlaybackRateMessage,
  SetPlaybackRateResponse,
  SetVolumeMessage,
  SetVolumeResponse,
  ToggleFullscreenMessage,
  ToggleFullscreenResponse,
  GetAuthStatusMessage,
  AuthStatusResponse,
  OpenSidePanelMessage,
  SidePanelOpenedResponse,
  SaveNoteMessage,
  SaveNoteResponse,
  StartAIJobMessage,
  AIJobStartedResponse,
  VideoStateResponse,
  ErrorMessage,
  TabUpdatedMessage,
  ContentScriptReadyMessage,
  ExtensionMessage,
  MessagePayload,
} from "./messages.js";
