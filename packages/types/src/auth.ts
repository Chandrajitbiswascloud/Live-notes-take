// =============================================================================
// @framenotes/types – Authentication & User Schemas
// Defines user profiles, authentication requests/responses, and JWT payloads.
// =============================================================================

import { z } from "zod";

// -----------------------------------------------------------------------------
// Enums
// -----------------------------------------------------------------------------

/** Role within the application. */
export const UserRoleSchema = z.enum(["user", "admin", "moderator"]);
export type UserRole = z.infer<typeof UserRoleSchema>;

/** OAuth provider identifiers. */
export const OAuthProviderSchema = z.enum(["google", "github"]);
export type OAuthProvider = z.infer<typeof OAuthProviderSchema>;

/** Account status. */
export const AccountStatusSchema = z.enum([
  "active",
  "suspended",
  "pending_verification",
  "deactivated",
]);
export type AccountStatus = z.infer<typeof AccountStatusSchema>;

// -----------------------------------------------------------------------------
// User
// -----------------------------------------------------------------------------

/** A full user profile record as stored in the database. */
export const UserSchema = z.object({
  /** Unique user identifier. */
  id: z.string().uuid(),

  /** User's email address (unique, used for login). */
  email: z
    .string()
    .email("Must be a valid email address")
    .max(254)
    .transform((v) => v.toLowerCase()),

  /** Display name. */
  displayName: z.string().min(1).max(100),

  /** URL to the user's avatar / profile picture. */
  avatarUrl: z.string().url().max(2048).optional(),

  /** Role within the application. */
  role: UserRoleSchema.default("user"),

  /** Account status. */
  status: AccountStatusSchema.default("active"),

  /** Whether the user's email address has been verified. */
  emailVerified: z.boolean().default(false),

  /** Hashed password (excluded from API responses). */
  passwordHash: z.string().optional(),

  /** Connected OAuth providers. */
  oauthProviders: z
    .array(
      z.object({
        provider: OAuthProviderSchema,
        providerUserId: z.string().min(1).max(500),
        connectedAt: z.coerce.date(),
      })
    )
    .default([]),

  /** Stripe customer ID (set after first billing interaction). */
  stripeCustomerId: z.string().max(255).optional(),

  /** User's current subscription plan slug. */
  planSlug: z.string().max(50).default("free"),

  /** Timezone (IANA format, e.g. "America/New_York"). */
  timezone: z.string().max(100).default("UTC"),

  /** Preferred locale / language code (BCP 47). */
  locale: z.string().max(35).default("en"),

  /** Timestamp of last successful login. */
  lastLoginAt: z.coerce.date().optional(),

  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type User = z.infer<typeof UserSchema>;

/** Public-safe user profile (excludes sensitive fields). */
export const UserPublicSchema = UserSchema.omit({
  passwordHash: true,
  stripeCustomerId: true,
  oauthProviders: true,
});
export type UserPublic = z.infer<typeof UserPublicSchema>;

// -----------------------------------------------------------------------------
// Registration
// -----------------------------------------------------------------------------

/** Payload for creating a new account via email + password. */
export const RegisterRequestSchema = z
  .object({
    /** Email address for the new account. */
    email: z
      .string()
      .email("Must be a valid email address")
      .max(254)
      .transform((v) => v.toLowerCase()),

    /** Chosen display name. */
    displayName: z.string().min(1).max(100).trim(),

    /**
     * Password – minimum 8 characters, at least one uppercase letter,
     * one lowercase letter, and one digit.
     */
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must not exceed 128 characters")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter")
      .regex(/[0-9]/, "Password must contain at least one digit"),

    /** Password confirmation – must match `password`. */
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

// -----------------------------------------------------------------------------
// Login
// -----------------------------------------------------------------------------

/** Payload for email + password login. */
export const LoginRequestSchema = z.object({
  /** Account email address. */
  email: z
    .string()
    .email("Must be a valid email address")
    .max(254)
    .transform((v) => v.toLowerCase()),

  /** Account password. */
  password: z.string().min(1, "Password is required").max(128),

  /** Whether to issue a long-lived refresh token. */
  rememberMe: z.boolean().default(false),
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;

// -----------------------------------------------------------------------------
// Token Payload (JWT claims)
// -----------------------------------------------------------------------------

/** The payload embedded in an access token (JWT). */
export const TokenPayloadSchema = z.object({
  /** Subject – the user ID. */
  sub: z.string().uuid(),

  /** User email. */
  email: z.string().email(),

  /** User role. */
  role: UserRoleSchema,

  /** User's current plan slug. */
  planSlug: z.string().max(50),

  /** Issued-at timestamp (Unix epoch seconds). */
  iat: z.number().int().nonnegative(),

  /** Expiration timestamp (Unix epoch seconds). */
  exp: z.number().int().nonnegative(),

  /** Issuer identifier. */
  iss: z.string().default("framenotes"),

  /** Token type: "access" or "refresh". */
  type: z.enum(["access", "refresh"]),
});

export type TokenPayload = z.infer<typeof TokenPayloadSchema>;

// -----------------------------------------------------------------------------
// Auth Responses
// -----------------------------------------------------------------------------

/** Successful authentication response (login / register / refresh). */
export const AuthResponseSchema = z.object({
  /** Short-lived access token (JWT). */
  accessToken: z.string().min(1),

  /** Long-lived refresh token. */
  refreshToken: z.string().min(1),

  /** Access token expiry in seconds from now. */
  expiresIn: z.number().int().positive(),

  /** Authenticated user's public profile. */
  user: UserPublicSchema,
});

export type AuthResponse = z.infer<typeof AuthResponseSchema>;

/** Refresh token request. */
export const RefreshTokenRequestSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required"),
});
export type RefreshTokenRequest = z.infer<typeof RefreshTokenRequestSchema>;

// -----------------------------------------------------------------------------
// Password Reset
// -----------------------------------------------------------------------------

/** Request a password-reset email. */
export const ForgotPasswordRequestSchema = z.object({
  email: z
    .string()
    .email("Must be a valid email address")
    .max(254)
    .transform((v) => v.toLowerCase()),
});
export type ForgotPasswordRequest = z.infer<typeof ForgotPasswordRequestSchema>;

/** Submit a new password with a reset token. */
export const ResetPasswordRequestSchema = z
  .object({
    /** The one-time reset token from the email link. */
    token: z.string().min(1),

    /** New password (same constraints as registration). */
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must not exceed 128 characters")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter")
      .regex(/[0-9]/, "Password must contain at least one digit"),

    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
export type ResetPasswordRequest = z.infer<typeof ResetPasswordRequestSchema>;

// -----------------------------------------------------------------------------
// Change Password (authenticated)
// -----------------------------------------------------------------------------

/** Change password while logged in. */
export const ChangePasswordRequestSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must not exceed 128 characters")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter")
      .regex(/[0-9]/, "Password must contain at least one digit"),
    confirmNewPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "Passwords do not match",
    path: ["confirmNewPassword"],
  });
export type ChangePasswordRequest = z.infer<typeof ChangePasswordRequestSchema>;
