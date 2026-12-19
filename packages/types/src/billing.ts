// =============================================================================
// @framenotes/types – Billing & Subscription Schemas
// Defines plans, subscriptions, usage records, and invoices for the
// FrameNotes SaaS billing system (Stripe-backed).
// =============================================================================

import { z } from "zod";

// -----------------------------------------------------------------------------
// Enums
// -----------------------------------------------------------------------------

/** Billing interval. */
export const BillingIntervalSchema = z.enum(["monthly", "yearly"]);
export type BillingInterval = z.infer<typeof BillingIntervalSchema>;

/** Subscription lifecycle status. */
export const SubscriptionStatusSchema = z.enum([
  /** Active and paid. */
  "active",
  /** Trial period (no charge yet). */
  "trialing",
  /** Payment failed, grace period. */
  "past_due",
  /** Cancelled by user, access until period end. */
  "cancelled",
  /** Fully expired / terminated. */
  "expired",
  /** Paused by user or system. */
  "paused",
  /** Incomplete initial payment (Stripe SCA flow). */
  "incomplete",
]);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

/** The type of usage metric being tracked. */
export const UsageMetricSchema = z.enum([
  /** Number of frames captured. */
  "frames_captured",
  /** Number of AI jobs executed. */
  "ai_jobs",
  /** Total AI tokens consumed. */
  "ai_tokens",
  /** Storage used in bytes. */
  "storage_bytes",
  /** Number of notes created. */
  "notes_created",
  /** Number of API requests made. */
  "api_requests",
]);
export type UsageMetric = z.infer<typeof UsageMetricSchema>;

/** Invoice status. */
export const InvoiceStatusSchema = z.enum([
  "draft",
  "open",
  "paid",
  "void",
  "uncollectible",
]);
export type InvoiceStatus = z.infer<typeof InvoiceStatusSchema>;

// -----------------------------------------------------------------------------
// Plan
// -----------------------------------------------------------------------------

/**
 * A billing plan / tier (e.g. Free, Pro, Team).
 * Defines the feature limits and pricing for each tier.
 */
export const PlanSchema = z.object({
  /** Unique plan identifier / slug (e.g. "free", "pro", "team"). */
  slug: z
    .string()
    .min(1)
    .max(50)
    .regex(/^[a-z][a-z0-9_-]*$/, "Slug must be lowercase alphanumeric with hyphens/underscores"),

  /** Human-readable plan name. */
  name: z.string().min(1).max(100),

  /** Short marketing description. */
  description: z.string().max(500).optional(),

  /** Whether this plan is currently available for new subscriptions. */
  isActive: z.boolean().default(true),

  /** Whether this is the default plan for new users. */
  isDefault: z.boolean().default(false),

  /** Sort order for display in pricing pages. */
  displayOrder: z.number().int().nonnegative().default(0),

  /** Monthly price in the smallest currency unit (e.g. cents). 0 for free plans. */
  priceMonthly: z.number().int().nonnegative().default(0),

  /** Yearly price in the smallest currency unit. 0 for free plans. */
  priceYearly: z.number().int().nonnegative().default(0),

  /** ISO 4217 currency code. */
  currency: z.string().length(3).toUpperCase().default("USD"),

  /** Stripe Price ID for monthly billing. */
  stripePriceIdMonthly: z.string().max(255).optional(),

  /** Stripe Price ID for yearly billing. */
  stripePriceIdYearly: z.string().max(255).optional(),

  /** Stripe Product ID. */
  stripeProductId: z.string().max(255).optional(),

  /** Feature limits for this plan. */
  limits: z.object({
    /** Maximum number of notes. -1 = unlimited. */
    maxNotes: z.number().int().default(-1),

    /** Maximum number of captured frames per note. -1 = unlimited. */
    maxFramesPerNote: z.number().int().default(50),

    /** Maximum total captured frames across all notes. -1 = unlimited. */
    maxTotalFrames: z.number().int().default(-1),

    /** Maximum storage in bytes. -1 = unlimited. */
    maxStorageBytes: z.number().int().default(-1),

    /** Maximum AI jobs per calendar month. -1 = unlimited. */
    maxAIJobsPerMonth: z.number().int().default(0),

    /** Maximum AI tokens per calendar month. -1 = unlimited. */
    maxAITokensPerMonth: z.number().int().default(0),

    /** Maximum file upload size in bytes. */
    maxUploadSizeBytes: z.number().int().positive().default(10_485_760),

    /** Whether the user can share notes publicly. */
    canSharePublic: z.boolean().default(false),

    /** Whether the user can export notes as PDF. */
    canExportPdf: z.boolean().default(false),

    /** Whether the user can use custom branding. */
    canCustomBrand: z.boolean().default(false),

    /** Whether the user has access to team / collaboration features. */
    canCollaborate: z.boolean().default(false),

    /** Whether the user has priority support. */
    hasPrioritySupport: z.boolean().default(false),

    /** Number of team members allowed (only for team plans). -1 = unlimited. */
    maxTeamMembers: z.number().int().default(1),
  }),

  /** Highlight features for the pricing page. */
  features: z
    .array(
      z.object({
        /** Short feature label. */
        label: z.string().max(200),
        /** Whether this feature is included in this plan. */
        included: z.boolean().default(true),
        /** Optional tooltip / description. */
        tooltip: z.string().max(500).optional(),
      })
    )
    .default([]),

  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type Plan = z.infer<typeof PlanSchema>;

// -----------------------------------------------------------------------------
// Subscription
// -----------------------------------------------------------------------------

/** A user's subscription to a plan. */
export const SubscriptionSchema = z.object({
  /** Unique subscription identifier. */
  id: z.string().uuid(),

  /** ID of the subscribing user. */
  userId: z.string().uuid(),

  /** Slug of the subscribed plan. */
  planSlug: z.string().min(1).max(50),

  /** Current subscription status. */
  status: SubscriptionStatusSchema.default("active"),

  /** Billing interval. */
  interval: BillingIntervalSchema,

  /** Stripe Subscription ID. */
  stripeSubscriptionId: z.string().max(255).optional(),

  /** Stripe Customer ID. */
  stripeCustomerId: z.string().max(255).optional(),

  /** Price being charged per interval in smallest currency unit. */
  priceAmount: z.number().int().nonnegative(),

  /** ISO 4217 currency code. */
  currency: z.string().length(3).toUpperCase().default("USD"),

  /** Start of the current billing period. */
  currentPeriodStart: z.coerce.date(),

  /** End of the current billing period. */
  currentPeriodEnd: z.coerce.date(),

  /** If cancelled, the date access ends. */
  cancelAt: z.coerce.date().optional(),

  /** Whether the subscription will cancel at the end of the current period. */
  cancelAtPeriodEnd: z.boolean().default(false),

  /** When cancellation was requested. */
  cancelledAt: z.coerce.date().optional(),

  /** Trial start date (if applicable). */
  trialStart: z.coerce.date().optional(),

  /** Trial end date (if applicable). */
  trialEnd: z.coerce.date().optional(),

  /** Metadata from Stripe or internal tags. */
  metadata: z.record(z.string(), z.string()).default({}),

  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type Subscription = z.infer<typeof SubscriptionSchema>;

// -----------------------------------------------------------------------------
// Usage Record
// -----------------------------------------------------------------------------

/**
 * A single usage metering record. These are accumulated per user per metric
 * per billing period and compared against plan limits.
 */
export const UsageRecordSchema = z.object({
  /** Unique record identifier. */
  id: z.string().uuid(),

  /** ID of the user this usage belongs to. */
  userId: z.string().uuid(),

  /** The usage metric being tracked. */
  metric: UsageMetricSchema,

  /** The quantity consumed in this record. */
  quantity: z.number().int().nonnegative(),

  /** Cumulative total for this metric in the current billing period. */
  periodTotal: z.number().int().nonnegative(),

  /** The plan limit for this metric in the current period (-1 = unlimited). */
  periodLimit: z.number().int(),

  /** Start of the billing period this record belongs to. */
  periodStart: z.coerce.date(),

  /** End of the billing period this record belongs to. */
  periodEnd: z.coerce.date(),

  /** Optional reference to the entity that generated this usage (e.g. job ID, note ID). */
  referenceId: z.string().uuid().optional(),

  /** Optional description of the usage event. */
  description: z.string().max(500).optional(),

  /** Timestamp of the usage event. */
  recordedAt: z.coerce.date(),

  createdAt: z.coerce.date(),
});

export type UsageRecord = z.infer<typeof UsageRecordSchema>;

// -----------------------------------------------------------------------------
// Usage Summary (aggregated view)
// -----------------------------------------------------------------------------

/** Aggregated usage summary for a user's current billing period. */
export const UsageSummarySchema = z.object({
  userId: z.string().uuid(),
  planSlug: z.string().max(50),
  periodStart: z.coerce.date(),
  periodEnd: z.coerce.date(),

  /** Per-metric breakdown. */
  metrics: z.array(
    z.object({
      metric: UsageMetricSchema,
      used: z.number().int().nonnegative(),
      limit: z.number().int().describe("-1 means unlimited"),
      /** Percentage used (0–100). Null if unlimited. */
      percentUsed: z.number().min(0).max(100).nullable(),
    })
  ),
});
export type UsageSummary = z.infer<typeof UsageSummarySchema>;

// -----------------------------------------------------------------------------
// Invoice (read-only, synced from Stripe)
// -----------------------------------------------------------------------------

/** A billing invoice record. */
export const InvoiceSchema = z.object({
  /** Unique invoice identifier. */
  id: z.string().uuid(),

  /** User ID. */
  userId: z.string().uuid(),

  /** Stripe Invoice ID. */
  stripeInvoiceId: z.string().max(255),

  /** Invoice status. */
  status: InvoiceStatusSchema,

  /** Total amount in smallest currency unit. */
  amountDue: z.number().int().nonnegative(),

  /** Amount already paid. */
  amountPaid: z.number().int().nonnegative(),

  /** ISO 4217 currency code. */
  currency: z.string().length(3).toUpperCase().default("USD"),

  /** URL to the Stripe-hosted invoice page. */
  hostedInvoiceUrl: z.string().url().max(2048).optional(),

  /** URL to download the invoice PDF. */
  invoicePdfUrl: z.string().url().max(2048).optional(),

  /** Billing period start. */
  periodStart: z.coerce.date(),

  /** Billing period end. */
  periodEnd: z.coerce.date(),

  /** When the invoice was paid (if paid). */
  paidAt: z.coerce.date().optional(),

  createdAt: z.coerce.date(),
});

export type Invoice = z.infer<typeof InvoiceSchema>;

// -----------------------------------------------------------------------------
// Checkout & Portal
// -----------------------------------------------------------------------------

/** Request to create a Stripe Checkout session for plan upgrade. */
export const CreateCheckoutSessionRequestSchema = z.object({
  /** Plan slug to subscribe to. */
  planSlug: z.string().min(1).max(50),

  /** Billing interval. */
  interval: BillingIntervalSchema,

  /** URL to redirect to after successful checkout. */
  successUrl: z.string().url().max(2048),

  /** URL to redirect to if checkout is cancelled. */
  cancelUrl: z.string().url().max(2048),
});
export type CreateCheckoutSessionRequest = z.infer<
  typeof CreateCheckoutSessionRequestSchema
>;

/** Response containing the Stripe Checkout session URL. */
export const CheckoutSessionResponseSchema = z.object({
  /** Stripe Checkout Session ID. */
  sessionId: z.string(),

  /** URL to redirect the user to. */
  url: z.string().url(),
});
export type CheckoutSessionResponse = z.infer<typeof CheckoutSessionResponseSchema>;

/** Request to create a Stripe Customer Portal session. */
export const CreatePortalSessionRequestSchema = z.object({
  /** URL to redirect back to after the user leaves the portal. */
  returnUrl: z.string().url().max(2048),
});
export type CreatePortalSessionRequest = z.infer<typeof CreatePortalSessionRequestSchema>;
