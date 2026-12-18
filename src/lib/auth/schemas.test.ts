import { describe, expect, it } from "vitest";
import {
  emailConfirmQuerySchema,
  magicLinkRequestSchema,
  sanitizeNextPath,
} from "./schemas";

describe("auth schemas", () => {
  it("normalizes and validates magic link request email", () => {
    const result = magicLinkRequestSchema.safeParse({
      email: "  Alex.Chen@Koya.IO ",
      next: "/?period=ytd",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("alex.chen@koya.io");
      expect(result.data.next).toBe("/?period=ytd");
    }
  });

  it("rejects invalid email on magic link request", () => {
    const result = magicLinkRequestSchema.safeParse({ email: "not-an-email" });
    expect(result.success).toBe(false);
  });

  it("validates PKCE code and token_hash /auth/confirm query params", () => {
    expect(
      emailConfirmQuerySchema.safeParse({
        code: "pkce-code-123",
        next: "/?period=last_90_days",
      }).success,
    ).toBe(true);

    expect(
      emailConfirmQuerySchema.safeParse({
        token_hash: "abc123",
        type: "magiclink",
        next: "/?period=ytd",
      }).success,
    ).toBe(true);

    expect(
      emailConfirmQuerySchema.safeParse({
        token_hash: "abc123",
        type: "signup",
      }).success,
    ).toBe(true);

    expect(
      emailConfirmQuerySchema.safeParse({
        token_hash: "abc123",
        type: "invite",
      }).success,
    ).toBe(true);

    expect(
      emailConfirmQuerySchema.safeParse({
        token_hash: "abc123",
        type: "unknown_type",
      }).success,
    ).toBe(false);
  });
});

describe("sanitizeNextPath", () => {
  it("allows safe relative dashboard paths with query strings", () => {
    expect(sanitizeNextPath("/")).toBe("/");
    expect(sanitizeNextPath("/?period=last_90_days")).toBe(
      "/?period=last_90_days",
    );
    expect(
      sanitizeNextPath("/?period=custom&start=2026-01-01&end=2026-03-31"),
    ).toBe("/?period=custom&start=2026-01-01&end=2026-03-31");
  });

  it("blocks open redirects and auth redirect loops", () => {
    expect(sanitizeNextPath("https://evil.example")).toBe("/");
    expect(sanitizeNextPath("//evil.example/path")).toBe("/");
    expect(sanitizeNextPath("/\\evil.example")).toBe("/");
    expect(sanitizeNextPath("/login")).toBe("/");
    expect(sanitizeNextPath("/login?next=/")).toBe("/");
    expect(sanitizeNextPath("/auth/confirm?code=123")).toBe("/");
    expect(sanitizeNextPath(undefined)).toBe("/");
    expect(sanitizeNextPath("")).toBe("/");
  });
});
