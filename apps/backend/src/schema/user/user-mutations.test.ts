import { describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";

// The auth config validates TOKEN_SECRET at import time.
vi.hoisted(() => {
  process.env.TOKEN_SECRET = "test-token-secret";
});

import { signAuthToken } from "./user-mutations";

describe("signAuthToken", () => {
  it("never embeds the user row, email, or password hash", () => {
    const token = signAuthToken(7);
    const payload = jwt.decode(token) as jwt.JwtPayload;

    expect(payload).toMatchObject({ aud: 7, purpose: "auth" });
    expect(Object.keys(payload).sort()).toEqual(
      expect.arrayContaining(["aud", "purpose"]),
    );
    expect(payload).not.toHaveProperty("user");
    expect(payload).not.toHaveProperty("email");
    expect(payload).not.toHaveProperty("hashedPassword");

    // A JWT payload is only base64-encoded, so no secret material may appear.
    expect(JSON.stringify(payload)).not.toMatch(/email|password|hash/i);
  });
});
