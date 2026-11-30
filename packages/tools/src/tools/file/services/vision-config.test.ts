import { describe, expect, it } from "vitest";
import {
  parseImageQuality,
  parseMaxImageEdge,
  parseVisionExecution,
  recordVisionText,
  runModelLoads,
  settleSequentially,
  shouldDownscale,
  type VisionTextFields,
} from "./vision-config";

describe("parseVisionExecution", () => {
  it("defaults to serial", () => {
    expect(parseVisionExecution(undefined)).toBe("serial");
    expect(parseVisionExecution("")).toBe("serial");
    expect(parseVisionExecution("nonsense")).toBe("serial");
  });

  it("accepts parallel regardless of case or padding", () => {
    expect(parseVisionExecution("parallel")).toBe("parallel");
    expect(parseVisionExecution("  PARALLEL  ")).toBe("parallel");
  });
});

describe("parseMaxImageEdge", () => {
  it("defaults to 1600", () => {
    expect(parseMaxImageEdge(undefined)).toBe(1600);
  });

  it("allows zero to disable downscaling", () => {
    expect(parseMaxImageEdge("0")).toBe(0);
  });

  it("treats a negative value as disabled", () => {
    expect(parseMaxImageEdge("-5")).toBe(-5);
  });

  it("rejects non-numeric values", () => {
    expect(parseMaxImageEdge("wide")).toBe(1600);
  });

  it("rounds down a positive value", () => {
    expect(parseMaxImageEdge("1024.9")).toBe(1024);
  });
});

describe("parseImageQuality", () => {
  it("defaults to 88", () => {
    expect(parseImageQuality(undefined)).toBe(88);
  });

  it("clamps to the JPEG range", () => {
    expect(parseImageQuality("0")).toBe(1);
    expect(parseImageQuality("200")).toBe(100);
  });
});

describe("shouldDownscale", () => {
  it("uses the longest edge", () => {
    expect(shouldDownscale(3024, 4032, 1600)).toBe(true);
    expect(shouldDownscale(1600, 1200, 1600)).toBe(false);
    expect(shouldDownscale(1200, 900, 1600)).toBe(false);
  });

  it("is disabled when the limit is zero", () => {
    expect(shouldDownscale(4032, 3024, 0)).toBe(false);
  });

  it("is disabled for a negative limit", () => {
    expect(shouldDownscale(4032, 3024, -1)).toBe(false);
  });
});

describe("recordVisionText", () => {
  it("records a description and its model", () => {
    const text: VisionTextFields = {};
    recordVisionText(text, {
      kind: "description",
      model: "vision-a",
      text: "A cat",
    });

    expect(text).toEqual({ description: "A cat", visionModel: "vision-a" });
  });

  it("keeps visionModel as an alias for OCR-only runs", () => {
    const text: VisionTextFields = {};
    recordVisionText(text, {
      kind: "ocr",
      model: "ocr-a",
      text: "hello",
    });

    expect(text).toEqual({
      ocr: "hello",
      ocrModel: "ocr-a",
      visionModel: "ocr-a",
    });
  });

  it("prefers the description model when both run", () => {
    const text: VisionTextFields = {};
    recordVisionText(text, {
      kind: "ocr",
      model: "ocr-a",
      text: "hello",
    });
    recordVisionText(text, {
      kind: "description",
      model: "vision-a",
      text: "A cat",
    });

    expect(text.visionModel).toBe("vision-a");
    expect(text.ocrModel).toBe("ocr-a");
  });
});

describe("runModelLoads", () => {
  it("loads models one at a time in serial mode", async () => {
    const events: string[] = [];

    await runModelLoads(
      ["vision", "ocr"],
      async (model) => {
        events.push(`start ${model}`);
        await new Promise((resolve) => setTimeout(resolve, 1));
        events.push(`end ${model}`);
      },
      "serial",
    );

    expect(events).toEqual([
      "start vision",
      "end vision",
      "start ocr",
      "end ocr",
    ]);
  });

  it("may overlap loads in parallel mode", async () => {
    const events: string[] = [];

    await runModelLoads(
      ["vision", "ocr"],
      async (model) => {
        events.push(`start ${model}`);
        await new Promise((resolve) => setTimeout(resolve, 1));
        events.push(`end ${model}`);
      },
      "parallel",
    );

    expect(events.slice(0, 2)).toEqual(["start vision", "start ocr"]);
  });
});

describe("settleSequentially", () => {
  it("keeps order and isolates failures", async () => {
    const results = await settleSequentially([1, 2, 3], async (value) => {
      if (value === 2) throw new Error("boom");
      return value * 10;
    });

    expect(results).toEqual([
      { status: "fulfilled", value: 10 },
      { status: "rejected", reason: new Error("boom") },
      { status: "fulfilled", value: 30 },
    ]);
  });

  it("runs jobs one at a time", async () => {
    const events: string[] = [];

    await settleSequentially([1, 2, 3], async (value) => {
      events.push(`start ${value}`);
      await new Promise((resolve) => setTimeout(resolve, 1));
      events.push(`end ${value}`);
      return value;
    });

    expect(events).toEqual([
      "start 1",
      "end 1",
      "start 2",
      "end 2",
      "start 3",
      "end 3",
    ]);
  });
});
