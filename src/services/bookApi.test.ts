import { afterEach, describe, expect, it, vi } from "vitest";
import { getDemoBooks } from "../data/demoBooks";
import { fetchBookById, fetchBooks, normalizeGoogleBook, normalizeOpenLibrary } from "./bookApi";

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

describe("demo catalogue fallback", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

  it("shows demo books when both services refuse the request, without retrying", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await fetchBooks("uzbek");
    expect(result.isDemo).toBe(true);
    expect(result.books.length).toBeGreaterThan(0);
    expect(result.books.every((book) => book.source === "demo")).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("stops waiting for services that never respond", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", (_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal!.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    }));
    const pending = fetchBooks("world");
    await vi.advanceTimersByTimeAsync(8000);
    expect((await pending).isDemo).toBe(true);
  });

  it("uses live books when one service works, and tries again after a demo result", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 429 })));
    expect((await fetchBooks("top")).isDemo).toBe(true);
    vi.stubGlobal("fetch", vi.fn(async (url: string) => url.includes("openlibrary")
      ? new Response(JSON.stringify({ docs: [{ key: "/works/OL1W", title: "Live Book" }] }))
      : new Response("{}", { status: 429 })));
    const result = await fetchBooks("top");
    expect(result.isDemo).toBe(false);
    expect(result.books.map((book) => book.title)).toEqual(["Live Book"]);
  });

  it("searches demo books with any apostrophe and opens them by id", async () => {
    expect(getDemoBooks("search", "o'tkan").map((book) => book.id)).toEqual(["demo:otkan-kunlar"]);
    expect(getDemoBooks("search", "no such book")).toEqual([]);
    expect((await fetchBookById("demo:navoiy"))?.title).toBe("Navoiy");
  });
});
