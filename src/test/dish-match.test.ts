import { describe, expect, it } from "vitest";

import { compareDishNames, findDishMatch, normalizeDishName } from "@/lib/dish-match";

describe("duplicate dessert matching", () => {
  it("treats capitalization, extra spaces and punctuation as the same dessert", () => {
    expect(compareDishNames("Chocolate-chip cookies", "chocolate chip cookies")).toBe("exact");
    expect(compareDishNames("  PUMPKIN   pie! ", "pumpkin pie")).toBe("exact");
    expect(normalizeDishName("Chocolate-chip cookies")).toBe(normalizeDishName("chocolate chip cookie"));
  });

  it("keeps meaningfully different desserts apart", () => {
    expect(compareDishNames("apple pie", "pumpkin pie")).toBe("different");
    expect(compareDishNames("chocolate cake", "carrot cake")).toBe("different");
    expect(compareDishNames("sugar cookies", "chocolate chip cookies")).toBe("different");
    expect(compareDishNames("apple pie", "maple pie")).toBe("different");
  });

  it("flags likely matches as similar, not exact", () => {
    expect(compareDishNames("choclate chip cookies", "chocolate chip cookies")).toBe("similar");
    expect(compareDishNames("double chocolate chip cookies", "chocolate chip cookies")).toBe("similar");
    expect(compareDishNames("choc chip cookies", "chocolate chip cookies")).toBe("exact");
  });

  it("ignores the dish being edited when checking for a match", () => {
    const dishes = [{ id: "1", name: "Pecan pie", category: "dessert", household: "The Smiths" }];
    expect(findDishMatch("pecan pie", "dessert", dishes)?.kind).toBe("exact");
    expect(findDishMatch("pecan pie", "dessert", dishes, "1")).toBeNull();
    expect(findDishMatch("pecan pie", "appetizer", dishes)).toBeNull();
  });
});
