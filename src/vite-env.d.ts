/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_OPENLIBRARY_API_URL?: string;
  readonly VITE_GOOGLE_BOOKS_API_URL?: string;
  readonly VITE_BOOK_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
