import { describe, expect, it } from "vitest";
import {
  FILE_DRAG_TYPE,
  hasInternalFileDrag,
  readDraggedIds,
  writeDraggedIds,
} from "./file-drag";

function fakeDataTransfer(initial: Record<string, string> = {}): DataTransfer {
  const data = new Map(Object.entries(initial));
  let effectAllowed = "uninitialized";

  return {
    get types() {
      return [...data.keys()];
    },
    getData: (type: string) => data.get(type) ?? "",
    setData: (type: string, value: string) => {
      data.set(type, value);
    },
    get effectAllowed() {
      return effectAllowed;
    },
    set effectAllowed(value: string) {
      effectAllowed = value;
    },
  } as unknown as DataTransfer;
}

describe("internal file drag payloads", () => {
  it("round-trips ids and requests a move", () => {
    const transfer = fakeDataTransfer();

    writeDraggedIds(transfer, [11, 12, 13]);

    expect(hasInternalFileDrag(transfer)).toBe(true);
    expect(readDraggedIds(transfer)).toEqual([11, 12, 13]);
    expect(transfer.effectAllowed).toBe("move");
  });

  it("does not treat an external file upload as an internal move", () => {
    const transfer = fakeDataTransfer({ Files: "" });

    expect(hasInternalFileDrag(transfer)).toBe(false);
    expect(readDraggedIds(transfer)).toBeNull();
  });

  it("returns an empty list for malformed data", () => {
    const transfer = fakeDataTransfer({ [FILE_DRAG_TYPE]: "not json" });

    expect(readDraggedIds(transfer)).toEqual([]);
  });

  it("drops non-numeric ids from the payload", () => {
    const transfer = fakeDataTransfer({
      [FILE_DRAG_TYPE]: JSON.stringify([1, "2", null, 3]),
    });

    expect(readDraggedIds(transfer)).toEqual([1, 3]);
  });
});
