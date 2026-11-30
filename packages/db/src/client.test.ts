import { describe, expect, it } from "vitest";
import { assertTableWritable, db } from "./client";

const writable = new Set(["todos", "fileEntries"]);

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

describe("assertTableWritable", () => {
  it("allows the trial workspace tables", () => {
    expect(() => assertTableWritable("todos", writable)).not.toThrow();
    expect(() => assertTableWritable("fileEntries", writable)).not.toThrow();
  });

  it("fails closed for any other table", () => {
    expect(() => assertTableWritable("users", writable)).toThrow(
      /cannot write to table "users"/,
    );
    expect(() => assertTableWritable("tasks", writable)).toThrow(
      /add it to TRIAL_TABLES/,
    );
  });

  it("treats an unknown table name as not writable", () => {
    expect(() => assertTableWritable("", writable)).toThrow(/"unknown"/);
  });
});
