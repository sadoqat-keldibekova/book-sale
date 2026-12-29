export type BookCategory = "home" | "uzbek" | "world" | "top" | "search";

export interface Book {
  id: string;
  title: string;
  authors: string[];
  cover: string;
  description: string;
  publisher: string;
  publishedYear?: number;
  pages?: number;
  isbn?: string;
  categories: string[];
  language?: string;
  rating?: number;
  ratingsCount?: number;
  price: number;
  originalPrice: number;
  stock: number;
  source: "openlibrary" | "google" | "demo";
}

export interface CatalogResult {
  books: Book[];
  isDemo: boolean;
}

export interface Review {
  id: string;
  bookId: string;
  userName: string;
  rating: number;
  text: string;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  joinedAt: string;
}

export interface Order {
  id: string;
  bookIds: string[];
  total: number;
  createdAt: string;
}
