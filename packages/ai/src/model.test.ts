import { describe, expect, it } from "vitest";
import {
  DEFAULT_DECISION_MODEL,
  DEFAULT_MODEL,
  resolveDecisionModel,
  resolveGenerationModel,
  resolveOcrModelName,
  resolveVisionModelName,
} from "./model";

describe("resolveGenerationModel", () => {
  it("prefers the user override", () => {
    expect(resolveGenerationModel("user-model", "app-model")).toBe(
      "user-model",
    );
  });

  it("falls back to the installation default", () => {
    expect(resolveGenerationModel(null, "app-model")).toBe("app-model");
  });

  it("falls back to the built-in default", () => {
    expect(resolveGenerationModel(null, null)).toBe(DEFAULT_MODEL);
  });

  it("treats blank values as unset", () => {
    expect(resolveGenerationModel("  ", "app-model")).toBe("app-model");
  });
});

describe("resolveDecisionModel", () => {
  it("uses the installation default when the user has no override", () => {
    expect(resolveDecisionModel(null, "decision-app")).toBe("decision-app");
  });

  it("falls back to the built-in decision model", () => {
    expect(resolveDecisionModel(null, null)).toBe(DEFAULT_DECISION_MODEL);
  });
});

describe("resolveVisionModelName", () => {
  it("prefers user, then installation, then environment", () => {
    expect(
      resolveVisionModelName("user-vision", "app-vision", "env-vision"),
    ).toBe("user-vision");
    expect(resolveVisionModelName(null, "app-vision", "env-vision")).toBe(
      "app-vision",
    );
    expect(resolveVisionModelName(null, null, "env-vision")).toBe("env-vision");
  });

  it("returns undefined when nothing is configured", () => {
    expect(resolveVisionModelName(null, null, undefined)).toBeUndefined();
  });
});

describe("resolveOcrModelName", () => {
  it("prefers user, installation, then OCR_MODEL", () => {
    expect(
      resolveOcrModelName("user-ocr", "app-ocr", "env-ocr", "vision"),
    ).toBe("user-ocr");
    expect(resolveOcrModelName(null, "app-ocr", "env-ocr", "vision")).toBe(
      "app-ocr",
    );
    expect(resolveOcrModelName(null, null, "env-ocr", "vision")).toBe(
      "env-ocr",
    );
  });

  it("falls back to the vision model", () => {
    expect(resolveOcrModelName(null, null, null, "vision")).toBe("vision");
  });

  it("returns undefined when neither OCR nor vision is configured", () => {
    expect(resolveOcrModelName(null, null, null, undefined)).toBeUndefined();
  });
});
