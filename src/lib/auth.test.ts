import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword, signSessionToken, verifySessionToken } from "./auth";

describe("Auth Security & JWT Session", () => {
  it("hashes and verifies passwords safely with bcryptjs", async () => {
    const hash = await hashPassword("placement2027");
    expect(hash).not.toBe("placement2027");
    expect(await verifyPassword("placement2027", hash)).toBe(true);
    expect(await verifyPassword("wrongpass", hash)).toBe(false);
  });

  it("signs and verifies JWT session payloads", async () => {
    const token = await signSessionToken({
      userId: "u_123",
      role: "STUDENT",
      name: "Aarav Sharma, CSE '27",
      email: "aarav.sharma@college.edu.in",
    });
    const decoded = await verifySessionToken(token);
    expect(decoded).toMatchObject({
      userId: "u_123",
      role: "STUDENT",
      name: "Aarav Sharma, CSE '27",
    });
    expect(await verifySessionToken("invalid.token.value")).toBeNull();
  });
});
