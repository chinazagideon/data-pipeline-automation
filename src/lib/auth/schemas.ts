import { z } from "zod";

export const magicLinkRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address"),
  next: z.string().optional(),
});

export const emailConfirmQuerySchema = z.union([
  z.object({
    code: z.string().min(1, "Missing authorization code"),
    next: z.string().optional(),
  }),
  z.object({
    token_hash: z.string().min(1, "Missing verification token"),
    type: z.enum([
      "signup",
      "invite",
      "magiclink",
      "email",
      "recovery",
      "email_change",
    ]),
    next: z.string().optional(),
  }),
]);

/**
 * Ensures post-auth redirect targets stay on the same origin and never loop back to /login.
 */
export function sanitizeNextPath(rawNext: string | null | undefined): string {
  if (!rawNext) {
    return "/";
  }

  const trimmed = rawNext.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\\")
  ) {
    return "/";
  }

  // Prevent redirect loops back into auth entry points
  if (
    trimmed === "/login" ||
    trimmed.startsWith("/login?") ||
    trimmed.startsWith("/login/") ||
    trimmed.startsWith("/auth/")
  ) {
    return "/";
  }

  return trimmed;
}
