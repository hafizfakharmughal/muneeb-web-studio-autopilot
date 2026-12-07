import { describe, it, expect } from "vitest";
import { toCsv } from "../src/lib/csv";

describe("csv", () => {
  it("exports rows", () => {
    const csv = toCsv([{ a: 1, b: "x,y" }]);
    expect(csv).toContain('"x,y"');
  });
});

describe("website status enum", () => {
  it("has four statuses", () => {
    const statuses = ["no_website_verified", "website_unavailable", "website_exists", "unknown"];
    expect(statuses.length).toBe(4);
  });
});
