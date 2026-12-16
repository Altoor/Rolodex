import { describe, expect, it } from "vitest";
import { db } from "./client";

describe("lazy production handle", () => {
  it("does not require DATABASE_URL when the module is imported", () => {
    const previous = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;

    try {
      expect(() => db.select).toThrow(/DATABASE_URL is not set/);
    } finally {
      if (previous === undefined) {
        delete process.env.DATABASE_URL;
      } else {
        process.env.DATABASE_URL = previous;
      }
    }
  });
});
