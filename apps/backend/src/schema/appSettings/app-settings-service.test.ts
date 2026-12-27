import { beforeEach, describe, expect, it, vi } from "vitest";

const { updateAppSettings } = vi.hoisted(() => ({
  updateAppSettings: vi.fn(async (input: Record<string, unknown>) => input),
}));

vi.mock("@repo/db", () => ({
  db: {
    query: {
      models: { findFirst: vi.fn() },
    },
    select: vi.fn(),
  },
  getAppSettings: vi.fn(),
  tasks: {},
  updateAppSettings,
}));

import { updateAppSettingsForApi } from "./app-settings-service";

describe("updateAppSettingsForApi maxChainDepth", () => {
  beforeEach(() => {
    updateAppSettings.mockClear();
  });

  it.each([0, -1, 1001, 1.5])("rejects invalid depth %p", async (value) => {
    await expect(
      updateAppSettingsForApi({ maxChainDepth: value }),
    ).rejects.toMatchObject({
      extensions: { code: "BAD_USER_INPUT" },
    });
    expect(updateAppSettings).not.toHaveBeenCalled();
  });

  it.each([1, 50, 1000])("accepts depth %p", async (value) => {
    await expect(
      updateAppSettingsForApi({ maxChainDepth: value }),
    ).resolves.toBeDefined();
    expect(updateAppSettings).toHaveBeenCalledWith({ maxChainDepth: value });
  });
});
