import { describe, expect, it } from "vitest";
import { resolveCategoriesInput } from "./resolve";

describe("resolveCategoriesInput", () => {
  it("treats a null category from an empty find_category as unset", async () => {
    await expect(
      resolveCategoriesInput(1, { category: null }),
    ).resolves.toBeUndefined();
    await expect(
      resolveCategoriesInput(1, { categories: null }),
    ).resolves.toBeUndefined();
    await expect(
      resolveCategoriesInput(1, { categoryId: null }),
    ).resolves.toBeUndefined();
  });

  it("still clears categories for an explicit empty value", async () => {
    await expect(
      resolveCategoriesInput(1, { category: "" }),
    ).resolves.toEqual([]);
    await expect(
      resolveCategoriesInput(1, { categories: [] }),
    ).resolves.toEqual([]);
  });
});
