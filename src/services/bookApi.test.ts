import { describe, expect, it } from "vitest";
import { normalizeGoogleBook, normalizeOpenLibrary } from "./bookApi";

describe("book catalog normalization", () => {
  it("normalizes Open Library records and provides stable sale metadata", () => {
    const doc = { key: "/works/OL123W", title: "Test Novel", author_name: ["A. Author"], cover_i: 42, first_publish_year: 1998 };
    const first = normalizeOpenLibrary(doc);
    const second = normalizeOpenLibrary(doc);
    expect(first?.id).toBe("ol:OL123W");
    expect(first?.cover).toContain("/42-L.jpg");
    expect(first?.price).toBe(second?.price);
    expect(first?.stock).toBe(second?.stock);
    expect(first?.authors).toEqual(["A. Author"]);
  });

  it("normalizes Google Books details and handles incomplete records", () => {
    expect(normalizeGoogleBook({ id: "volume-1", volumeInfo: { title: "Another Story", authors: ["B. Writer"], pageCount: 210, language: "en" } }))
      .toMatchObject({ id: "gb:volume-1", title: "Another Story", pages: 210, source: "google" });
    expect(normalizeGoogleBook({ id: "missing-title", volumeInfo: {} })).toBeNull();
    expect(normalizeOpenLibrary({ key: "/works/no-title" })).toBeNull();
  });
});
