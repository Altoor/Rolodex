import { describe, expect, it } from "vitest";
import { toolConfigControls } from "./toolConfigControls";

function controls(schema: unknown, excluded?: readonly string[]) {
  return toolConfigControls(schema, excluded).map(({ key, kind }) => [
    key,
    kind,
  ]);
}

describe("toolConfigControls", () => {
  it("gives set_state an enum, a boolean and a text field", () => {
    expect(
      controls({
        type: "object",
        properties: {
          format: {
            type: "string",
            description: "How to serialize the tool state.",
            enum: ["json", "text"],
            default: "json",
          },
          clearToolState: {
            type: "boolean",
            description: "Clear toolState after replacing state.",
            default: true,
          },
          state: {
            type: "string",
            description: "Set the state directly.",
          },
        },
      }),
    ).toEqual([
      ["format", "enum"],
      ["clearToolState", "boolean"],
      ["state", "text"],
    ]);
  });

  it("surfaces audio controls but leaves language and ids in JSON", () => {
    const schema = {
      type: "object",
      properties: {
        id: { type: "number", description: "File id." },
        path: { type: "string", description: "Relative path." },
        transcribe: { type: "boolean", description: "Transcribe." },
        language: { type: "string", description: "BCP-47 code." },
        model: { type: "string", description: "Whisper model." },
        maxBytes: { type: "number", description: "Max size." },
        includeState: { type: "boolean", description: "Include state." },
      },
    };

    expect(controls(schema, ["model"])).toEqual([
      ["path", "path"],
      ["transcribe", "boolean"],
      ["maxBytes", "number"],
      ["includeState", "boolean"],
    ]);
  });

  it("leaves unknown free-form strings JSON-only", () => {
    expect(
      controls({
        type: "object",
        properties: {
          query: { type: "string", description: "Search text." },
        },
      }),
    ).toEqual([]);
  });
});
