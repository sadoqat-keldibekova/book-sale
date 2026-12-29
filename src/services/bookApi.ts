import { getDemoBookById, getDemoBooks } from "../data/demoBooks";
import type { Book, BookCategory, CatalogResult } from "../types/book";

const OPEN_LIBRARY_URL = (import.meta.env.VITE_OPENLIBRARY_API_URL || "https://openlibrary.org").replace(/\/$/, "");
const GOOGLE_BOOKS_URL = (import.meta.env.VITE_GOOGLE_BOOKS_API_URL || "https://www.googleapis.com/books/v1").replace(/\/$/, "");
const GOOGLE_BOOKS_KEY = import.meta.env.VITE_BOOK_API_KEY;
const CACHE_TTL = 5 * 60 * 1000;
const REQUEST_TIMEOUT = 8000;
const cache = new Map<string, { expiresAt: number; books: Book[] }>();
const inFlight = new Map<string, Promise<CatalogResult>>();

// Errors that a second attempt will not fix, such as a used-up quota or a timeout.
class FinalRequestError extends Error {}

const QUERIES: Record<Exclude<BookCategory, "home" | "top" | "search">, string> = {
  uzbek: "Abdulla Qodiriy OR Cho‘lpon OR Alisher Navoiy OR Oybek OR O‘tkir Hoshimov OR Chingiz Aytmatov",
  world: "Erich Maria Remarque OR Leo Tolstoy OR Fyodor Dostoevsky OR Albert Camus OR George Orwell",
};

function stableNumber(id: string, min: number, max: number): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return min + (Math.abs(hash) % (max - min + 1));
}

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeOpenLibrary(doc: Record<string, unknown>): Book | null {
  const title = clean(doc.title);
  const key = clean(doc.key);
  if (!title || !key) return null;
  const id = `ol:${key.replace(/^\/works\//, "")}`;
  const coverId = typeof doc.cover_i === "number" ? doc.cover_i : undefined;
  const originalPrice = stableNumber(id, 70000, 185000);
  const year = Array.isArray(doc.first_publish_year) ? undefined : doc.first_publish_year;
  return {
    id,
    title,
    authors: Array.isArray(doc.author_name) ? doc.author_name.filter((item): item is string => typeof item === "string") : [],
    cover: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : "",
    description: "",
    publisher: Array.isArray(doc.publisher) && typeof doc.publisher[0] === "string" ? doc.publisher[0] : "",
    publishedYear: typeof year === "number" ? year : undefined,
    pages: typeof doc.number_of_pages_median === "number" ? doc.number_of_pages_median : undefined,
    isbn: Array.isArray(doc.isbn) && typeof doc.isbn[0] === "string" ? doc.isbn[0] : undefined,
    categories: Array.isArray(doc.subject) ? doc.subject.filter((item): item is string => typeof item === "string").slice(0, 5) : [],
    language: Array.isArray(doc.language) && typeof doc.language[0] === "string" ? doc.language[0] : undefined,
    rating: typeof doc.ratings_average === "number" ? Math.min(5, doc.ratings_average) : undefined,
    ratingsCount: typeof doc.ratings_count === "number" ? doc.ratings_count : undefined,
    price: Math.round(originalPrice * 0.8 / 1000) * 1000,
    originalPrice,
    stock: stableNumber(`${id}:stock`, 2, 24),
    source: "openlibrary",
  };
}

export function normalizeGoogleBook(item: Record<string, unknown>): Book | null {
  const idRaw = clean(item.id);
  const volume = item.volumeInfo as Record<string, unknown> | undefined;
  if (!idRaw || !volume) return null;
  const title = clean(volume.title);
  if (!title) return null;
  const id = `gb:${idRaw}`;
  const imageLinks = volume.imageLinks as Record<string, unknown> | undefined;
  const cover = clean(imageLinks?.thumbnail || imageLinks?.smallThumbnail).replace(/^http:/, "https:");
  const sale = item.saleInfo as Record<string, unknown> | undefined;
  const retail = sale?.retailPrice as Record<string, unknown> | undefined;
  const listedPrice = typeof retail?.amount === "number" ? Math.round(retail.amount * 13000) : undefined;
  const originalPrice = listedPrice && listedPrice > 0 ? listedPrice : stableNumber(id, 70000, 185000);
  const description = clean(volume.description).replace(/<[^>]*>/g, " ");
  return {
    id,
    title,
    authors: Array.isArray(volume.authors) ? volume.authors.filter((item): item is string => typeof item === "string") : [],
    cover,
    description,
    publisher: clean(volume.publisher),
    publishedYear: Number.parseInt(clean(volume.publishedDate).slice(0, 4), 10) || undefined,
    pages: typeof volume.pageCount === "number" ? volume.pageCount : undefined,
    isbn: Array.isArray(volume.industryIdentifiers)
      ? clean((volume.industryIdentifiers[0] as Record<string, unknown> | undefined)?.identifier) || undefined
      : undefined,
    categories: Array.isArray(volume.categories) ? volume.categories.filter((entry): entry is string => typeof entry === "string") : [],
    language: clean(volume.language),
    rating: typeof volume.averageRating === "number" ? Math.min(5, volume.averageRating) : undefined,
    ratingsCount: typeof volume.ratingsCount === "number" ? volume.ratingsCount : undefined,
    price: Math.round(originalPrice * 0.8 / 1000) * 1000,
    originalPrice,
    stock: stableNumber(`${id}:stock`, 2, 24),
    source: "google",
  };
}

async function fetchJson(url: string, signal?: AbortSignal, attempt = 0): Promise<unknown> {
  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort();
  if (signal?.aborted) cancel();
  signal?.addEventListener("abort", cancel);
  const timer = setTimeout(() => { timedOut = true; cancel(); }, REQUEST_TIMEOUT);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      const message = `Book service returned ${response.status}`;
      throw response.status < 500 ? new FinalRequestError(message) : new Error(message);
    }
    return await response.json();
  } catch (error) {
    if (timedOut) throw new FinalRequestError("Book service took too long to respond");
    if (signal?.aborted || error instanceof FinalRequestError || attempt >= 2) throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
  await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
  return fetchJson(url, signal, attempt + 1);
}

function googleUrl(query: string, limit: number): string {
  const url = new URL(`${GOOGLE_BOOKS_URL}/volumes`);
  url.searchParams.set("q", query);
  url.searchParams.set("maxResults", String(limit));
  url.searchParams.set("printType", "books");
  if (GOOGLE_BOOKS_KEY) url.searchParams.set("key", GOOGLE_BOOKS_KEY);
  return url.toString();
}

async function queryOpenLibrary(query: string, limit: number, signal?: AbortSignal): Promise<Book[]> {
  const url = new URL(`${OPEN_LIBRARY_URL}/search.json`);
  url.searchParams.set("q", query);
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("fields", "key,title,author_name,cover_i,first_publish_year,publisher,number_of_pages_median,isbn,subject,language,ratings_average,ratings_count");
  const result = await fetchJson(url.toString(), signal) as { docs?: Record<string, unknown>[] };
  return (result.docs || []).map(normalizeOpenLibrary).filter((book): book is Book => book !== null);
}

async function queryGoogle(query: string, limit: number, signal?: AbortSignal): Promise<Book[]> {
  const result = await fetchJson(googleUrl(query, limit), signal) as { items?: Record<string, unknown>[] };
  return (result.items || []).map(normalizeGoogleBook).filter((book): book is Book => book !== null);
}

function dedupe(books: Book[]): Book[] {
  const seen = new Set<string>();
  return books.filter((book) => {
    const key = book.title.toLocaleLowerCase().replace(/[^a-z0-9]/g, "");
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function fetchBooks(category: BookCategory, options: { query?: string; signal?: AbortSignal; refresh?: boolean } = {}): Promise<CatalogResult> {
  const query = options.query?.trim();
  const normalizedCategory = category === "search" ? "search" : category;
  const cacheKey = `${normalizedCategory}:${query || ""}`;
  const cached = cache.get(cacheKey);
  if (!options.refresh && cached && cached.expiresAt > Date.now()) return { books: cached.books, isDemo: false };
  const pending = inFlight.get(cacheKey);
  if (pending && !options.signal) return pending;

  const request = (async () => {
    let searchQuery = query || "";
    if (!searchQuery && category === "home") searchQuery = "classic literature";
    else if (!searchQuery && category === "top") searchQuery = "best selling fiction";
    else if (!searchQuery && category in QUERIES) searchQuery = QUERIES[category as keyof typeof QUERIES];

    const limit = category === "home" ? 36 : 24;
    const requests = await Promise.allSettled([
      queryOpenLibrary(searchQuery, limit, options.signal),
      queryGoogle(searchQuery, limit, options.signal),
    ]);
    const books = dedupe(requests.flatMap((result) => result.status === "fulfilled" ? result.value : []));
    if (options.signal?.aborted) throw new DOMException("Request aborted", "AbortError");
    // Not cached, so the next request tries the live services again.
    if (requests.every((result) => result.status === "rejected")) return { books: getDemoBooks(category, query), isDemo: true };
    if (category === "top") books.sort((a, b) => (b.rating || 0) * Math.log1p(b.ratingsCount || 0) - (a.rating || 0) * Math.log1p(a.ratingsCount || 0));
    if (category === "home") {
      for (let i = books.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [books[i], books[j]] = [books[j], books[i]];
      }
    }
    cache.set(cacheKey, { books, expiresAt: Date.now() + CACHE_TTL });
    return { books, isDemo: false };
  })();
  if (!options.signal) inFlight.set(cacheKey, request);
  try {
    return await request;
  } finally {
    inFlight.delete(cacheKey);
  }
}

export async function fetchBookDetails(book: Book, signal?: AbortSignal): Promise<Book> {
  if (book.source === "demo") return book;
  try {
    if (book.source === "google") {
      const item = await fetchJson(`${GOOGLE_BOOKS_URL}/volumes/${encodeURIComponent(book.id.slice(3))}${GOOGLE_BOOKS_KEY ? `?key=${encodeURIComponent(GOOGLE_BOOKS_KEY)}` : ""}`, signal) as Record<string, unknown>;
      return normalizeGoogleBook(item) || book;
    }
    const key = book.id.slice(3);
    const data = await fetchJson(`${OPEN_LIBRARY_URL}/works/${encodeURIComponent(key)}.json`, signal) as Record<string, unknown>;
    const descriptionField = data.description;
    const description = typeof descriptionField === "string"
      ? descriptionField
      : typeof descriptionField === "object" && descriptionField !== null
        ? clean((descriptionField as Record<string, unknown>).value)
        : "";
    const subjects = Array.isArray(data.subjects) ? data.subjects.filter((entry): entry is string => typeof entry === "string").slice(0, 12) : book.categories;
    return { ...book, description, categories: subjects };
  } catch (error) {
    if (signal?.aborted) throw error;
    return book;
  }
}

export async function fetchBookById(id: string, signal?: AbortSignal): Promise<Book | null> {
  const [source, ...parts] = id.split(":");
  const key = parts.join(":");
  if (source === "demo") return getDemoBookById(id);
  if (!key || (source !== "ol" && source !== "gb")) return null;
  if (source === "gb") {
    const item = await fetchJson(`${GOOGLE_BOOKS_URL}/volumes/${encodeURIComponent(key)}${GOOGLE_BOOKS_KEY ? `?key=${encodeURIComponent(GOOGLE_BOOKS_KEY)}` : ""}`, signal) as Record<string, unknown>;
    return normalizeGoogleBook(item);
  }
  const work = await fetchJson(`${OPEN_LIBRARY_URL}/works/${encodeURIComponent(key)}.json`, signal) as Record<string, unknown>;
  const title = clean(work.title);
  if (!title) return null;
  const descriptionField = work.description;
  const description = typeof descriptionField === "string"
    ? descriptionField
    : typeof descriptionField === "object" && descriptionField !== null
      ? clean((descriptionField as Record<string, unknown>).value)
      : "";
  const coverId = Array.isArray(work.covers) && typeof work.covers[0] === "number" ? work.covers[0] : undefined;
  const originalPrice = stableNumber(id, 70000, 185000);
  return {
    id,
    title,
    authors: [],
    cover: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : "",
    description,
    publisher: "",
    categories: Array.isArray(work.subjects) ? work.subjects.filter((entry): entry is string => typeof entry === "string").slice(0, 12) : [],
    price: Math.round(originalPrice * 0.8 / 1000) * 1000,
    originalPrice,
    stock: stableNumber(`${id}:stock`, 2, 24),
    source: "openlibrary",
  };
}
