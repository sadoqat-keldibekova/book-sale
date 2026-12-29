import type { Book, BookCategory } from "../types/book";

type DemoSeed = Pick<Book, "title" | "authors" | "publishedYear" | "description" | "categories" | "language"> & {
  slug: string;
  shelf: "uzbek" | "world";
  featured?: boolean;
  price: number;
};

// Shown only when both book services are unavailable. Prices and stock are demo values.
const SEEDS: DemoSeed[] = [
  { slug: "otkan-kunlar", shelf: "uzbek", featured: true, title: "O‘tkan kunlar", authors: ["Abdulla Qodiriy"], publishedYear: 1926, price: 96000, language: "uz", categories: ["Uzbek literature", "Historical fiction"], description: "Otabek va Kumush muhabbati hamda XIX asr Turkiston hayoti haqidagi roman." },
  { slug: "mehrobdan-chayon", shelf: "uzbek", title: "Mehrobdan chayon", authors: ["Abdulla Qodiriy"], publishedYear: 1929, price: 88000, language: "uz", categories: ["Uzbek literature", "Historical fiction"], description: "Anvar va Ra’no taqdiri orqali Qo‘qon xonligi davrini tasvirlagan roman." },
  { slug: "kecha-va-kunduz", shelf: "uzbek", title: "Kecha va kunduz", authors: ["Cho‘lpon"], publishedYear: 1936, price: 84000, language: "uz", categories: ["Uzbek literature", "Fiction"], description: "Zebi ismli yosh qizning taqdiri haqidagi roman." },
  { slug: "qutlug-qon", shelf: "uzbek", title: "Qutlug‘ qon", authors: ["Oybek"], publishedYear: 1940, price: 79000, language: "uz", categories: ["Uzbek literature", "Historical fiction"], description: "Yo‘lchi obrazi orqali XX asr boshidagi Toshkent hayotini ko‘rsatgan roman." },
  { slug: "navoiy", shelf: "uzbek", featured: true, title: "Navoiy", authors: ["Oybek"], publishedYear: 1944, price: 92000, language: "uz", categories: ["Uzbek literature", "Historical fiction"], description: "Alisher Navoiy hayoti haqidagi tarixiy roman." },
  { slug: "shum-bola", shelf: "uzbek", featured: true, title: "Shum bola", authors: ["G‘afur G‘ulom"], publishedYear: 1936, price: 68000, language: "uz", categories: ["Uzbek literature", "Humour"], description: "Uydan qochgan sho‘x bolaning sarguzashtlari haqidagi qissa." },
  { slug: "pride-and-prejudice", shelf: "world", featured: true, title: "Pride and Prejudice", authors: ["Jane Austen"], publishedYear: 1813, price: 98000, language: "en", categories: ["World literature", "Romance"], description: "Elizabeth Bennet and Mr Darcy learn to look past their first impressions." },
  { slug: "jane-eyre", shelf: "world", title: "Jane Eyre", authors: ["Charlotte Brontë"], publishedYear: 1847, price: 94000, language: "en", categories: ["World literature", "Romance"], description: "A governess looks for independence and love at Thornfield Hall." },
  { slug: "crime-and-punishment", shelf: "world", featured: true, title: "Crime and Punishment", authors: ["Fyodor Dostoevsky"], publishedYear: 1866, price: 112000, language: "en", categories: ["World literature", "Psychological fiction"], description: "A former student in St Petersburg commits a murder and struggles with his conscience." },
  { slug: "war-and-peace", shelf: "world", title: "War and Peace", authors: ["Leo Tolstoy"], publishedYear: 1869, price: 145000, language: "en", categories: ["World literature", "Historical fiction"], description: "Several Russian families live through the Napoleonic wars." },
  { slug: "nineteen-eighty-four", shelf: "world", featured: true, title: "1984", authors: ["George Orwell"], publishedYear: 1949, price: 86000, language: "en", categories: ["World literature", "Dystopian fiction"], description: "Winston Smith questions a state that watches everyone." },
  { slug: "the-stranger", shelf: "world", title: "The Stranger", authors: ["Albert Camus"], publishedYear: 1942, price: 76000, language: "en", categories: ["World literature", "Philosophical fiction"], description: "Meursault faces trial and the judgement of the people around him." },
];

const DEMO_BOOKS: (Book & { shelf: DemoSeed["shelf"]; featured: boolean })[] = SEEDS.map((seed, index) => ({
  id: `demo:${seed.slug}`,
  title: seed.title,
  authors: seed.authors,
  cover: "",
  description: seed.description,
  publisher: "",
  publishedYear: seed.publishedYear,
  categories: seed.categories,
  language: seed.language,
  price: seed.price,
  originalPrice: Math.round((seed.price * 1.25) / 1000) * 1000,
  stock: 4 + (index % 6),
  source: "demo",
  shelf: seed.shelf,
  featured: Boolean(seed.featured),
}));

// Uzbek text uses several apostrophe characters, so they are ignored when searching.
function searchable(value: string): string {
  return value.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’‘`ʻʼ]/g, "");
}

export function getDemoBooks(category: BookCategory, query = ""): Book[] {
  const words = searchable(query).split(/\s+/).filter(Boolean);
  return DEMO_BOOKS.filter((book) => {
    if (words.length) {
      const text = searchable(`${book.title} ${book.authors.join(" ")}`);
      return words.every((word) => text.includes(word));
    }
    if (category === "uzbek" || category === "world") return book.shelf === category;
    if (category === "top") return book.featured;
    return true;
  });
}

export function getDemoBookById(id: string): Book | null {
  return DEMO_BOOKS.find((book) => book.id === id) ?? null;
}
