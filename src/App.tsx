import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ChevronRight,
  CircleHelp, Headphones, Heart, Home, Languages, LogOut, Menu,
  Mic, Moon, MoreHorizontal, Quote, Search, Send, Share2, ShieldCheck, ShoppingBag,
  Shuffle, Sparkles, Star, Sun, UserRound, X,
} from "lucide-react";
import { fetchBookById, fetchBookDetails, fetchBooks } from "./services/bookApi";
import type { Book, BookCategory, Order, Review, User } from "./types/book";

type Language = "UZ" | "EN" | "RU";
type Theme = "light" | "dark";
type SpeechRecognitionLike = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void;
};
type SpeechWindow = Window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };

const I18N: Record<Language, Record<string, string>> = {
  UZ: {
    home: "Asosiy sahifa", uzbek: "O‘zbek adabiyoti", world: "Jahon adabiyoti", top: "Top yuqori", profile: "Profil",
    search: "Kitob yoki muallifni qidiring...", bag: "Savat", shuffle: "Aralashtirish", explore: "Barchasini ko‘rish",
    discover: "Yangi olamlarni kashf eting", hero: "Har bir kitob — yangi bir hayot.", heroSub: "Sevimli hikoyalaringizni toping, to‘plang va o‘qing.",
    handpicked: "Siz uchun tanlandi", featured: "Bugungi tavsiya", seeAll: "Hammasi", popular: "O‘quvchilar tanlovi",
    best: "Eng sara kitoblar", authors: "Mualliflar ovozi", searchResults: "Qidiruv natijalari", noResults: "Hozircha kitob topilmadi.",
    apiError: "Kitoblar yuklanmadi. Internet aloqasini tekshirib qayta urinib ko‘ring.", retry: "Qayta urinish",
    addCart: "Savatga qo‘shish", buyNow: "Sotib olish", share: "Ulashish", save: "O‘qish ro‘yxati",
    saved: "Saqlangan", synopsis: "Annotatsiya", more: "Ko‘proq", less: "Yopish", details: "Kitob haqida",
    author: "Muallif", publisher: "Nashriyot", pages: "Sahifa", year: "Nashr yili", format: "Format", isbn: "ISBN", narrator: "Suxandon", ageRating: "Yosh chegarasi",
    genres: "Ruknlar", readers: "O‘quvchilar", stock: "Mavjud", related: "O‘xshash kitoblar",
    reviews: "Kitob haqida fikrlar", writeReview: "Fikringizni yozing", submitReview: "Fikr qoldirish",
    questions: "Qisqa savol-javob", q1: "Kitobni qanday xarid qilaman?", a1: "Savatga qo‘shib, savat bo‘limidan buyurtmani tasdiqlang.",
    q2: "Xaridlarim saqlanadimi?", a2: "Ha, buyurtmalaringiz profilingizda saqlanadi.",
    cartEmpty: "Savatingiz hozircha bo‘sh.", subtotal: "Jami", checkout: "Buyurtmani tasdiqlash", checkoutDone: "Buyurtma qabul qilindi!",
    profileTitle: "Sizning kitobxonlik olamingiz", signIn: "Kirish", signUp: "Ro‘yxatdan o‘tish",
    name: "Ismingiz", email: "Elektron pochta", password: "Parol", createAccount: "Hisob yaratish",
    welcome: "Xush kelibsiz", logout: "Profildan chiqish", orderHistory: "Buyurtmalar tarixi", favorites: "Saqlangan kitoblar",
    cartCount: "Savatchadagi kitoblar", authRequired: "Davom etish uchun profilingizga kiring.",
    authError: "Ma’lumotlar noto‘g‘ri yoki bu email avval ro‘yxatdan o‘tgan.", emptyFavorites: "Saqlangan kitoblar yo‘q.",
    mobileLink: "Hikoyani ulashing", shareHint: "Bu kitobni do‘stingizga yuboring", shareCopied: "Havola nusxalandi!", voiceSearch: "Ovozli qidiruv",
    lightTheme: "Yorug‘ mavzu", darkTheme: "Qorong‘i mavzu", privacyNote: "Hisobingiz faqat shu qurilmada saqlanadi.", checkoutNote: "Sinov buyurtmasi · To‘lov olinmaydi",
    listening: "Tinglayapman…", voiceUnsupported: "Bu brauzerda ovozli qidiruv ishlamaydi.", micError: "Mikrofonga ruxsat berilmadi.",
    sale: "Chegirma", onSale: "Sotuvda", loginHint: "Hisobingiz bormi?", signupHint: "Yangi kitobxonmisiz?",
    welcomeBack: "Yana ko‘rishganimizdan xursandmiz.", signInAction: "Kirish", verified: "Haqiqiy kataloglar",
    demoCatalog: "Kitob xizmatlari hozir javob bermayapti. Namunaviy katalog ko‘rsatilmoqda.",
    minutes: "daqiqa o‘qish", books: "kitob", available: "kitob mavjud", footer: "Hikoyalar sizni kutmoqda.",
  },
  EN: {
    home: "Home", uzbek: "Uzbek Literature", world: "World Literature", top: "Top Rated", profile: "Profile",
    search: "Search books or authors...", bag: "Bag", shuffle: "Shuffle", explore: "Explore all",
    discover: "Discover new worlds", hero: "Every book opens a new life.", heroSub: "Find, collect, and read your next favorite story.",
    handpicked: "Picked for you", featured: "Today's pick", seeAll: "See all", popular: "Readers' choice",
    best: "Books worth keeping", authors: "Voices of authors", searchResults: "Search results", noResults: "No books found just yet.",
    apiError: "Books couldn't load. Check your connection and try again.", retry: "Try again",
    addCart: "Add to bag", buyNow: "Buy now", share: "Share", save: "Save to list",
    saved: "Saved", synopsis: "Synopsis", more: "Read more", less: "Show less", details: "About the book",
    author: "Author", publisher: "Publisher", pages: "Pages", year: "Published", format: "Format", isbn: "ISBN", narrator: "Narrator", ageRating: "Age rating",
    genres: "Genres", readers: "Readers", stock: "In stock", related: "You may also like",
    reviews: "Reader reviews", writeReview: "Write your thoughts", submitReview: "Post review",
    questions: "Quick questions", q1: "How do I buy a book?", a1: "Add it to your bag, then confirm your order in the bag.",
    q2: "Will my purchases be saved?", a2: "Yes, your orders are kept in your profile.",
    cartEmpty: "Your bag is looking a little light.", subtotal: "Subtotal", checkout: "Place order", checkoutDone: "Order confirmed!",
    profileTitle: "Your reading world", signIn: "Sign in", signUp: "Create account",
    name: "Your name", email: "Email address", password: "Password", createAccount: "Create account",
    welcome: "Welcome", logout: "Sign out", orderHistory: "Order history", favorites: "Saved books",
    cartCount: "Books in your bag", authRequired: "Sign in to your profile to continue.",
    authError: "Those details don't match, or this email is already registered.", emptyFavorites: "No saved books yet.",
    mobileLink: "Share the story", shareHint: "Send this book to someone you love", shareCopied: "Link copied!", voiceSearch: "Voice search",
    lightTheme: "Light mode", darkTheme: "Dark mode", privacyNote: "Your account stays on this device.", checkoutNote: "Demo order · No payment is taken",
    listening: "Listening…", voiceUnsupported: "Voice search isn't supported in this browser.", micError: "Microphone permission was denied.",
    sale: "Off", onSale: "On sale", loginHint: "Already have an account?", signupHint: "New around here?",
    welcomeBack: "Welcome back. Your next story awaits.", signInAction: "Sign in", verified: "Real-world catalogs",
    demoCatalog: "The book services are not responding. Showing a demo catalogue.",
    minutes: "min read", books: "books", available: "available", footer: "Stories are waiting for you.",
  },
  RU: {
    home: "Главная", uzbek: "Узбекская литература", world: "Мировая литература", top: "Лучшие", profile: "Профиль",
    search: "Найти книгу или автора...", bag: "Корзина", shuffle: "Перемешать", explore: "Все книги",
    discover: "Открывайте новые миры", hero: "Каждая книга — новая жизнь.", heroSub: "Находите, собирайте и читайте любимые истории.",
    handpicked: "Подобрано для вас", featured: "Выбор дня", seeAll: "Все", popular: "Выбор читателей",
    best: "Книги, которые хочется хранить", authors: "Голоса авторов", searchResults: "Результаты поиска", noResults: "Книги пока не найдены.",
    apiError: "Не удалось загрузить книги. Проверьте соединение и попробуйте снова.", retry: "Повторить",
    addCart: "В корзину", buyNow: "Купить", share: "Поделиться", save: "В список",
    saved: "Сохранено", synopsis: "Аннотация", more: "Подробнее", less: "Свернуть", details: "О книге",
    author: "Автор", publisher: "Издательство", pages: "Страниц", year: "Год издания", format: "Формат", isbn: "ISBN", narrator: "Чтец", ageRating: "Возрастное ограничение",
    genres: "Жанры", readers: "Читателей", stock: "В наличии", related: "Похожие книги",
    reviews: "Отзывы читателей", writeReview: "Напишите отзыв", submitReview: "Оставить отзыв",
    questions: "Частые вопросы", q1: "Как купить книгу?", a1: "Добавьте книгу в корзину и подтвердите заказ в корзине.",
    q2: "Сохраняются ли мои покупки?", a2: "Да, ваши заказы сохраняются в профиле.",
    cartEmpty: "Ваша корзина пока пуста.", subtotal: "Итого", checkout: "Оформить заказ", checkoutDone: "Заказ оформлен!",
    profileTitle: "Ваш читательский мир", signIn: "Войти", signUp: "Регистрация",
    name: "Ваше имя", email: "Электронная почта", password: "Пароль", createAccount: "Создать аккаунт",
    welcome: "Добро пожаловать", logout: "Выйти из профиля", orderHistory: "История заказов", favorites: "Избранные книги",
    cartCount: "Книг в корзине", authRequired: "Войдите в профиль, чтобы продолжить.",
    authError: "Данные не совпадают или этот email уже зарегистрирован.", emptyFavorites: "В избранном пока пусто.",
    mobileLink: "Поделитесь историей", shareHint: "Отправьте книгу близкому человеку", shareCopied: "Ссылка скопирована!", voiceSearch: "Голосовой поиск",
    lightTheme: "Светлая тема", darkTheme: "Тёмная тема", privacyNote: "Аккаунт хранится только на этом устройстве.", checkoutNote: "Тестовый заказ · Оплата не взимается",
    listening: "Слушаю…", voiceUnsupported: "Голосовой поиск не поддерживается в этом браузере.", micError: "Нет доступа к микрофону.",
    sale: "Скидка", onSale: "Распродажа", loginHint: "Уже есть аккаунт?", signupHint: "Вы здесь впервые?",
    welcomeBack: "С возвращением. Вас ждёт новая история.", signInAction: "Войти", verified: "Настоящие каталоги",
    demoCatalog: "Книжные сервисы сейчас недоступны. Показан демо-каталог.",
    minutes: "мин чтения", books: "книг", available: "в наличии", footer: "Истории ждут вас.",
  },
};

const NAV: { id: BookCategory | "profile"; icon: typeof Home; key: string }[] = [
  { id: "home", icon: Home, key: "home" },
  { id: "uzbek", icon: BookOpen, key: "uzbek" },
  { id: "world", icon: Sparkles, key: "world" },
  { id: "top", icon: Star, key: "top" },
  { id: "profile", icon: UserRound, key: "profile" },
];
const STORAGE = { theme: "kitob-theme", language: "kitob-language", users: "kitob-users", user: "kitob-user", cart: "kitob-cart", favorites: "kitob-favorites", orders: "kitob-orders", reviews: "kitob-reviews", catalog: "kitob-catalog" };

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : fallback;
  } catch {
    return fallback;
  }
}
function writeStorage<T>(key: string, value: T): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) { console.error(`Unable to persist ${key}`, error); }
}
function money(value: number): string {
  return new Intl.NumberFormat("uz-UZ", { style: "currency", currency: "UZS", maximumFractionDigits: 0 }).format(value);
}
function initials(name: string): string {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
}
async function hashPassword(password: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const digest = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" }, key, 256);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => { const timer = window.setTimeout(() => setDebounced(value), delay); return () => window.clearTimeout(timer); }, [value, delay]);
  return debounced;
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => readStorage(STORAGE.theme, "light"));
  const [language, setLanguage] = useState<Language>(() => readStorage(STORAGE.language, "UZ"));
  const [category, setCategory] = useState<BookCategory | "profile">("home");
  const [books, setBooks] = useState<Book[]>([]);
  const [isDemo, setIsDemo] = useState(false);
  const [bookIndex, setBookIndex] = useState<Record<string, Book>>(() => Object.fromEntries(readStorage<Book[]>(STORAGE.catalog, []).map((book) => [book.id, book])));
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search, 320);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [detail, setDetail] = useState<Book | null>(null);
  const [cart, setCart] = useState<string[]>(() => readStorage(STORAGE.cart, []));
  const [favorites, setFavorites] = useState<string[]>(() => readStorage(STORAGE.favorites, []));
  const [orders, setOrders] = useState<Order[]>(() => readStorage(STORAGE.orders, []));
  const [users, setUsers] = useState<User[]>(() => readStorage(STORAGE.users, []));
  const [user, setUser] = useState<User | null>(() => readStorage(STORAGE.user, null));
  const [reviews, setReviews] = useState<Review[]>(() => readStorage(STORAGE.reviews, []));
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authError, setAuthError] = useState("");
  const [showMore, setShowMore] = useState(false);
  const [reviewText, setReviewText] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [toast, setToast] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [interim, setInterim] = useState("");
  const recognition = useRef<SpeechRecognitionLike | null>(null);
  const t = I18N[language];
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = language.toLowerCase();
    writeStorage(STORAGE.theme, theme);
    writeStorage(STORAGE.language, language);
  }, [theme, language]);
  useEffect(() => { writeStorage(STORAGE.cart, cart); }, [cart]);
  useEffect(() => { writeStorage(STORAGE.favorites, favorites); }, [favorites]);
  useEffect(() => { writeStorage(STORAGE.orders, orders); }, [orders]);
  useEffect(() => { writeStorage(STORAGE.users, users); }, [users]);
  useEffect(() => { writeStorage(STORAGE.user, user); }, [user]);
  useEffect(() => { writeStorage(STORAGE.reviews, reviews); }, [reviews]);
  useEffect(() => { writeStorage(STORAGE.catalog, Object.values(bookIndex)); }, [bookIndex]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const controller = new AbortController();
    const isSearch = Boolean(debouncedSearch.trim());
    setLoading(true);
    setError("");
    fetchBooks(isSearch ? "search" : category === "profile" ? "home" : category, { query: isSearch ? debouncedSearch : undefined, signal: controller.signal, refresh: !isSearch && category === "home" && refreshKey > 0 })
      .then((result) => {
        setBooks(result.books);
        setIsDemo(result.isDemo);
        setBookIndex((current) => ({ ...current, ...Object.fromEntries(result.books.map((book) => [book.id, book])) }));
      })
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : t.apiError);
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [category, debouncedSearch, refreshKey]);

  useEffect(() => {
    const match = window.location.pathname.match(/^\/book\/(.+)$/);
    if (!match) {
      if (window.location.pathname === "/profile") setCategory("profile");
      return;
    }
    let id: string;
    try { id = decodeURIComponent(match[1]); } catch { return; }
    const controller = new AbortController();
    fetchBookById(id, controller.signal).then((book) => {
      if (!book || controller.signal.aborted) return;
      setSelectedBook(book);
      setBookIndex((current) => ({ ...current, [book.id]: book }));
    }).catch((cause: unknown) => {
      if (!(cause instanceof DOMException && cause.name === "AbortError")) setError(t.apiError);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const syncProfile = () => setCategory((current) => window.location.pathname === "/profile" ? "profile" : current === "profile" ? "home" : current);
    window.addEventListener("popstate", syncProfile);
    return () => window.removeEventListener("popstate", syncProfile);
  }, []);

  useEffect(() => {
    if (!selectedBook) { setDetail(null); return; }
    const controller = new AbortController();
    setDetail(selectedBook);
    fetchBookDetails(selectedBook, controller.signal).then((result) => {
      setDetail(result);
      setBookIndex((current) => ({ ...current, [result.id]: result }));
    }).catch(() => undefined);
    window.history.pushState({ bookId: selectedBook.id }, "", `/book/${encodeURIComponent(selectedBook.id)}`);
    const handlePop = () => { setSelectedBook(null); };
    window.addEventListener("popstate", handlePop);
    return () => { controller.abort(); window.removeEventListener("popstate", handlePop); };
  }, [selectedBook?.id]);

  const title = useMemo(() => {
    if (debouncedSearch.trim()) return t.searchResults;
    return t[category] || t.home;
  }, [category, debouncedSearch, t]);
  const cartBooks = useMemo(() => cart.map((id) => bookIndex[id] || null).filter((book): book is Book => book !== null), [cart, bookIndex]);
  const favoritesInView = useMemo(() => favorites.map((id) => bookIndex[id] || null).filter((book): book is Book => book !== null), [favorites, bookIndex]);
  const heroBook = books[0];
  const cardBooks = books.slice(debouncedSearch ? 0 : 1);
  const reviewList = reviews.filter((review) => review.bookId === detail?.id);

  const setPage = (page: BookCategory | "profile") => {
    setCategory(page);
    setSearch("");
    setSelectedBook(null);
    setMobileOpen(false);
    if (page === "profile") {
      setAuthError("");
      window.history.pushState({}, "", "/profile");
    } else {
      window.history.pushState({}, "", "/");
    }
  };
  const requireUser = (): boolean => {
    if (user) return true;
    setToast(t.authRequired);
    setAuthMode("signin");
    setCartOpen(false);
    setPage("profile");
    return false;
  };
  const addToCart = (book: Book, openDrawer = true) => {
    if (!requireUser()) return;
    setBookIndex((current) => ({ ...current, [book.id]: book }));
    setCart((current) => current.includes(book.id) ? current : [...current, book.id]);
    setToast(`${book.title} · ${t.addCart}`);
    if (openDrawer) setCartOpen(true);
  };
  const toggleFavorite = (book: Book) => {
    if (!requireUser()) return;
    setBookIndex((current) => ({ ...current, [book.id]: book }));
    setFavorites((current) => current.includes(book.id) ? current.filter((id) => id !== book.id) : [...current, book.id]);
    setToast(favorites.includes(book.id) ? t.details : t.saved);
  };
  const shareBook = async (book: Book) => {
    const link = `${window.location.origin}/book/${encodeURIComponent(book.id)}`;
    try {
      if (navigator.share) await navigator.share({ title: book.title, text: book.authors.join(", "), url: link });
      else { await navigator.clipboard.writeText(link); setToast(t.shareCopied); }
    } catch (cause) {
      if (cause instanceof Error && cause.name !== "AbortError") setToast(t.shareCopied);
    }
  };
  const startVoiceSearch = () => {
    const speechWindow = window as SpeechWindow;
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition) { setVoiceError(t.voiceUnsupported); setToast(t.voiceUnsupported); return; }
    setVoiceError("");
    const speech = new Recognition();
    speech.lang = language === "UZ" ? "uz-UZ" : language === "RU" ? "ru-RU" : "en-US";
    speech.continuous = false;
    speech.interimResults = true;
    speech.onresult = (event) => {
      let finalText = "";
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0]?.transcript || "";
        if (event.results[i].isFinal) finalText += transcript;
        else interimText += transcript;
      }
      setInterim(interimText);
      if (finalText) { setSearch(finalText.trim()); setInterim(""); }
    };
    speech.onerror = (event) => { setListening(false); setVoiceError(event.error === "not-allowed" ? t.micError : event.error); };
    speech.onend = () => { setListening(false); setInterim(""); };
    recognition.current?.stop();
    recognition.current = speech;
    setListening(true);
    speech.start();
  };
  const signIn = async (form: FormData) => {
    const email = String(form.get("email") || "").trim().toLowerCase();
    const [saltHex, savedHash] = (users.find((item) => item.email === email)?.passwordHash || "").split(":");
    const salt = saltHex ? new Uint8Array(saltHex.match(/.{1,2}/g)?.map((byte) => Number.parseInt(byte, 16)) || []) : new Uint8Array();
    const passwordHash = await hashPassword(String(form.get("password") || ""), salt);
    const found = users.find((item) => item.email === email && item.passwordHash === `${saltHex}:${passwordHash}` && savedHash === passwordHash);
    if (!found) { setAuthError(t.authError); return; }
    setUser(found);
    setAuthError("");
    setToast(t.welcome);
  };
  const signUp = async (form: FormData) => {
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim().toLowerCase();
    const password = String(form.get("password") || "");
    if (!name || !email || password.length < 8 || users.some((item) => item.email === email)) { setAuthError(t.authError); return; }
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const saltHex = Array.from(salt).map((byte) => byte.toString(16).padStart(2, "0")).join("");
    const newUser: User = { id: crypto.randomUUID(), name, email, passwordHash: `${saltHex}:${await hashPassword(password, salt)}`, joinedAt: new Date().toISOString() };
    setUsers((current) => [...current, newUser]);
    setUser(newUser);
    setAuthError("");
    setToast(t.welcome);
  };
  const submitAuth = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError("");
    const form = new FormData(event.currentTarget);
    void (authMode === "signin" ? signIn(form) : signUp(form));
  };
  const checkout = () => {
    if (!requireUser()) return;
    if (!cartBooks.length) return;
    setOrders((current) => [{ id: crypto.randomUUID(), bookIds: cartBooks.map((book) => book.id), total: cartBooks.reduce((sum, book) => sum + book.price, 0), createdAt: new Date().toISOString() }, ...current]);
    setCart([]);
    setCartOpen(false);
    setToast(t.checkoutDone);
  };
  const postReview = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!detail || !requireUser() || !reviewText.trim()) return;
    setReviews((current) => [{ id: crypto.randomUUID(), bookId: detail.id, userName: user!.name, rating: reviewRating, text: reviewText.trim(), createdAt: new Date().toISOString() }, ...current]);
    setReviewText("");
    setToast(t.submitReview);
  };
  const closeDetail = () => {
    setSelectedBook(null);
    if (window.location.pathname.startsWith("/book/")) window.history.pushState({}, "", "/");
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <a className="brand" href="/" onClick={(event) => { event.preventDefault(); setPage("home"); }}>
          <span className="brand-mark"><BookOpen size={20} strokeWidth={2.2} /></span><span className="brand-name">kitob<span>.</span></span>
        </a>
        <div className="sidebar-label">{t.discover}</div>
        <nav className="side-nav" aria-label="Main navigation">
          {NAV.map(({ id, icon: Icon, key }) => (
            <button key={id} className={`nav-item ${id === (category === "search" ? "home" : category) && !debouncedSearch ? "nav-active" : ""}`} onClick={() => setPage(id)} aria-current={id === category ? "page" : undefined}>
              <Icon size={19} strokeWidth={1.8} /><span>{t[key]}</span>{id === "profile" && user && <span className="nav-user-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="note-icon"><Sparkles size={16} /></span>
            <p>{t.footer}</p>
            <div className="note-decoration" aria-hidden="true">❧</div>
          </div>
          <p className="sidebar-copyright">© 2025 kitob. <span>Made for curious minds.</span></p>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open menu" onClick={() => setMobileOpen((open) => !open)}><Menu size={20} /></button>
          <div className="search-wrap">
            <Search size={18} className="search-icon" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t.search} aria-label={t.search} />
            {interim && <span className="interim-transcript">{interim}</span>}
            {search && <button className="search-clear" onClick={() => setSearch("")} aria-label="Clear search"><X size={15} /></button>}
            <button className={`voice-button ${listening ? "voice-listening" : ""}`} onClick={startVoiceSearch} aria-label={listening ? t.listening : t.voiceSearch} title={listening ? t.listening : t.voiceSearch}>
              {listening ? <span className="voice-pulse"><Mic size={17} /></span> : <Mic size={17} />}
            </button>
          </div>
          {voiceError && <span className="voice-error" role="status">{voiceError}</span>}
          <div className="top-actions">
            <label className="language-select"><Languages size={16} /><select value={language} onChange={(event) => setLanguage(event.target.value as Language)} aria-label="Language"><option value="UZ">UZ</option><option value="EN">EN</option><option value="RU">RU</option></select><ChevronDown size={12} /></label>
            <button className="icon-button theme-toggle" aria-label={theme === "light" ? t.darkTheme : t.lightTheme} title={theme === "light" ? t.darkTheme : t.lightTheme} onClick={() => setTheme(theme === "light" ? "dark" : "light")}>{theme === "light" ? <Moon size={18} /> : <Sun size={18} />}</button>
            <button className="bag-button" onClick={() => setCartOpen(true)} aria-label={`${t.bag}, ${cart.length}`}>
              <ShoppingBag size={18} /><span className="bag-label">{t.bag}</span>{cart.length > 0 && <span className="bag-count">{cart.length}</span>}
            </button>
          </div>
        </header>

        <div className="content-wrap">
          {category === "profile" && !debouncedSearch ? (
            <section className="profile-page">
              <div className="profile-heading"><div className="eyebrow"><span className="eyebrow-dot" />{t.profile}</div><h1>{t.profileTitle}</h1><p>{t.welcomeBack}</p></div>
              {user ? <div className="profile-layout">
                <article className="profile-card">
                  <div className="profile-avatar">{initials(user.name)}</div><span className="profile-kicker">{t.welcome}</span><h2>{user.name}</h2><p>{user.email}</p>
                  <div className="profile-stats"><div><strong>{cart.length}</strong><span>{t.cartCount}</span></div><div><strong>{orders.length}</strong><span>{t.orderHistory}</span></div></div>
                  <button className="outline-button logout-button" onClick={() => { setUser(null); setToast(t.logout); }}><LogOut size={16} />{t.logout}</button>
                </article>
                <div className="profile-content">
                  <section className="profile-section"><h3>{t.favorites}<span>{favorites.length}</span></h3>{favoritesInView.length ? <div className="book-grid compact-grid">{favoritesInView.map((book) => <BookCard key={book.id} book={book} saved={favorites.includes(book.id)} onOpen={setSelectedBook} onCart={addToCart} onSave={toggleFavorite} t={t} />)}</div> : <p className="muted-empty">{t.emptyFavorites}</p>}</section>
                  <section className="profile-section"><h3>{t.orderHistory}<span>{orders.length}</span></h3>{orders.length ? orders.map((order) => <div className="order-row" key={order.id}><span className="order-check"><Check size={15} /></span><div><strong>{order.bookIds.length} {t.books}</strong><small>{new Date(order.createdAt).toLocaleDateString(language === "UZ" ? "uz-UZ" : language === "RU" ? "ru-RU" : "en-US")}</small></div><b>{money(order.total)}</b></div>) : <p className="muted-empty">{t.orderHistory} — 0</p>}</section>
                </div>
              </div> : <div className="auth-layout">
                <div className="auth-art"><span className="auth-orbit orbit-one" /><span className="auth-orbit orbit-two" /><BookOpen size={47} /><Quote size={20} className="auth-quote" /><p>“A reader lives a thousand lives before he dies.”</p><small>George R. R. Martin</small></div>
                <form className="auth-card" onSubmit={submitAuth}>
                  <div className="auth-tabs"><button type="button" className={authMode === "signin" ? "auth-tab active" : "auth-tab"} onClick={() => { setAuthMode("signin"); setAuthError(""); }}>{t.signIn}</button><button type="button" className={authMode === "signup" ? "auth-tab active" : "auth-tab"} onClick={() => { setAuthMode("signup"); setAuthError(""); }}>{t.signUp}</button></div>
                  <h2>{authMode === "signup" ? t.createAccount : t.welcomeBack}</h2><p className="auth-subtitle">{authMode === "signup" ? t.signupHint : t.loginHint}</p>
                  {authMode === "signup" && <label className="form-label">{t.name}<input name="name" autoComplete="name" required placeholder={t.name} /></label>}
                  <label className="form-label">{t.email}<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>
                  <label className="form-label">{t.password}<input name="password" type="password" autoComplete={authMode === "signup" ? "new-password" : "current-password"} minLength={8} required placeholder="••••••••" /></label>
                  {authError && <p className="form-error" role="alert">{authError}</p>}
                  <button className="primary-button auth-submit" type="submit">{authMode === "signup" ? t.createAccount : t.signInAction}<ArrowRight size={17} /></button>
                  <div className="privacy-note"><ShieldCheck size={14} /> {t.privacyNote}</div>
                </form>
              </div>}
            </section>
          ) : (
            <>
              {!debouncedSearch && category === "home" && heroBook && !loading && <Hero book={heroBook} t={t} onOpen={setSelectedBook} onShuffle={() => setRefreshKey((value) => value + 1)} />}
              {isDemo && !loading && !error && <div className="demo-notice" role="status"><CircleHelp size={17} /><span>{t.demoCatalog}</span><button className="text-button" onClick={() => setRefreshKey((value) => value + 1)}>{t.retry}<ArrowRight size={14} /></button></div>}
              {!debouncedSearch && !loading && !error && !isDemo && books.length > 0 && <div className="section-lead"><div className="lead-icon"><ShieldCheck size={16} /></div><span>{t.verified}</span><span className="lead-divider" /><span>{books.length} {t.books}</span><span className="lead-right"><Headphones size={14} /> {t.authors}</span></div>}
              <section className="catalog-section">
                <div className="section-heading">
                  <div><div className="eyebrow"><span className="eyebrow-dot" />{debouncedSearch ? t.searchResults : category === "home" ? t.handpicked : t.popular}</div><h2>{title}</h2></div>
                  {category === "home" && !debouncedSearch && <button className="shuffle-button" onClick={() => setRefreshKey((value) => value + 1)}><Shuffle size={15} />{t.shuffle}</button>}
                </div>
                {loading && <div className="loading-grid">{Array.from({ length: 8 }, (_, i) => <div className="skeleton-card" key={i}><div className="skeleton-cover" /><div className="skeleton-line" /><div className="skeleton-line short" /></div>)}</div>}
                {!loading && error && <div className="status-card error-card"><CircleHelp size={25} /><p>{error || t.apiError}</p><button className="outline-button" onClick={() => setRefreshKey((value) => value + 1)}>{t.retry}<ArrowRight size={15} /></button></div>}
                {!loading && !error && books.length === 0 && <div className="status-card"><BookOpen size={28} /><p>{t.noResults}</p></div>}
                {!loading && !error && books.length > 0 && (debouncedSearch ? <div className="results-caption">{books.length} {t.books} · <button onClick={() => setSearch("")}>{t.explore}<ArrowRight size={14} /></button></div> : null)}
                {!loading && !error && books.length > 0 && <div className="book-grid">{cardBooks.map((book) => <BookCard key={book.id} book={book} saved={favorites.includes(book.id)} onOpen={setSelectedBook} onCart={addToCart} onSave={toggleFavorite} t={t} />)}</div>}
              </section>
              {!debouncedSearch && category === "home" && <section className="quote-banner"><div className="quote-mark">“</div><div><p>Books are a uniquely portable magic.</p><span>— Stephen King</span></div><div className="quote-sparkle"><Sparkles size={24} /></div></section>}
            </>
          )}
          <footer className="site-footer"><span>© 2025 kitob.</span><span>{t.footer}</span><span className="footer-decoration">Read more. Be more.</span></footer>
        </div>
      </main>

      {selectedBook && detail && <BookDetail book={detail} t={t} language={language} saved={favorites.includes(detail.id)} inCart={cart.includes(detail.id)} showMore={showMore} onMore={() => setShowMore((value) => !value)} onClose={closeDetail} onCart={() => addToCart(detail)} onBuy={() => addToCart(detail)} onSave={() => toggleFavorite(detail)} onShare={() => void shareBook(detail)} reviews={reviewList} reviewText={reviewText} setReviewText={setReviewText} reviewRating={reviewRating} setReviewRating={setReviewRating} onReview={postReview} onRelated={setSelectedBook} allBooks={books} />}

      {cartOpen && <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}><aside className="cart-drawer" aria-label={t.bag}>
        <div className="drawer-head"><div><span className="eyebrow"><span className="eyebrow-dot" />{t.bag}</span><h2>{t.bag}<span className="drawer-count"> {cart.length}</span></h2></div><button className="icon-button" aria-label="Close cart" onClick={() => setCartOpen(false)}><X size={19} /></button></div>
        {cartBooks.length ? <><div className="cart-items">{cartBooks.map((book) => <article className="cart-item" key={book.id}><img src={book.cover || fallbackCover(book.title)} alt="" onError={(event) => { event.currentTarget.src = fallbackCover(book.title); }} /><div className="cart-item-info"><button className="cart-item-title" onClick={() => { setCartOpen(false); setSelectedBook(book); }}>{book.title}</button><span>{book.authors.join(", ")}</span><b>{money(book.price)}</b></div><button className="remove-item" aria-label={`Remove ${book.title}`} onClick={() => setCart((current) => current.filter((id) => id !== book.id))}><X size={15} /></button></article>)}</div><div className="drawer-checkout"><div className="subtotal-row"><span>{t.subtotal}</span><strong>{money(cartBooks.reduce((sum, book) => sum + book.price, 0))}</strong></div><button className="primary-button checkout-button" onClick={checkout}>{t.checkout}<ArrowRight size={17} /></button><small>{t.checkoutNote}</small></div></> : <div className="cart-empty"><div className="empty-bag-icon"><ShoppingBag size={27} /></div><p>{t.cartEmpty}</p><button className="text-button" onClick={() => setCartOpen(false)}>{t.explore}<ArrowRight size={14} /></button></div>}
      </aside></div>}
      {toast && <div className="toast-message" role="status"><Check size={16} />{toast}</div>}
      {mobileOpen && <button className="mobile-dismiss" aria-label="Close menu" onClick={() => setMobileOpen(false)} />}
    </div>
  );
}

function fallbackCover(title: string): string {
  const monogram = title.split(/\s+/).slice(0, 3).map((part) => part[0] || "").join("").toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="560" viewBox="0 0 400 560"><rect width="400" height="560" fill="#e9e5d9"/><rect x="22" y="22" width="356" height="516" rx="8" fill="#f3f0e8" stroke="#d7d0c0" stroke-width="2"/><path d="M56 96h288" stroke="#cfc8b8" stroke-width="2"/><text x="200" y="282" fill="#9b624c" font-family="Georgia,serif" font-size="94" text-anchor="middle">${monogram}</text><path d="M115 356h170M145 374h110" stroke="#cfc8b8" stroke-width="3"/><text x="200" y="474" fill="#777367" font-family="Arial,sans-serif" font-size="13" letter-spacing="3" text-anchor="middle">KITOB CATALOG</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function Hero({ book, t, onOpen, onShuffle }: { book: Book; t: Record<string, string>; onOpen: (book: Book) => void; onShuffle: () => void }) {
  const [imageBroken, setImageBroken] = useState(false);
  const cover = imageBroken || !book.cover ? fallbackCover(book.title) : book.cover;
  return <section className="hero-panel">
    <img className="hero-image" src={cover} alt="" onError={() => setImageBroken(true)} />
    <div className="hero-scrim" />
    <div className="hero-copy"><div className="hero-pill"><Sparkles size={13} />{t.featured}</div><span className="hero-kicker">{t.discover}</span><h1>{t.hero}</h1><p>{t.heroSub}</p><div className="hero-actions"><button className="hero-cta" onClick={() => onOpen(book)}>{t.explore}<ArrowRight size={16} /></button><button className="hero-shuffle" onClick={onShuffle}><Shuffle size={15} />{t.shuffle}</button></div></div>
    <div className="hero-book"><div className="hero-cover-frame"><img src={cover} alt={book.title} onError={() => setImageBroken(true)} /><div className="cover-shadow" /></div><div className="hero-book-info"><span>{book.authors[0] || t.author}</span><b>{book.title}</b><div><Star size={13} fill="currentColor" /> {book.rating?.toFixed(1) || "—"} <span>·</span> {money(book.price)}</div></div><span className="hero-index">01 <span>/</span> 24</span></div>
    <div className="hero-decoration hero-leaf">✳</div><div className="hero-decoration hero-circle" />
  </section>;
}

function BookCard({ book, saved, onOpen, onCart, onSave, t }: { book: Book; saved: boolean; onOpen: (book: Book) => void; onCart: (book: Book) => void; onSave: (book: Book) => void; t: Record<string, string> }) {
  const [broken, setBroken] = useState(false);
  const discount = Math.round((1 - book.price / book.originalPrice) * 100);
  return <article className="book-card">
    <div className="book-cover-wrap">
      <button className="book-cover-button" onClick={() => onOpen(book)} aria-label={`View ${book.title}`}>
        <img src={broken || !book.cover ? fallbackCover(book.title) : book.cover} alt={`Cover of ${book.title}`} loading="lazy" onError={() => setBroken(true)} />
        <span className="cover-overlay"><span><BookOpen size={16} />{t.explore}</span></span>
      </button>
      <span className="sale-tag">−{discount}%</span>
      <button className={`favorite-button ${saved ? "favorite-active" : ""}`} aria-label={saved ? t.saved : t.save} onClick={() => onSave(book)}><Heart size={16} fill={saved ? "currentColor" : "none"} /></button>
      <button className="quick-add" aria-label={t.addCart} onClick={() => onCart(book)}><ShoppingBag size={16} /></button>
    </div>
    <div className="book-meta"><button className="book-title" onClick={() => onOpen(book)}>{book.title}</button><span className="book-author">{book.authors[0] || "—"}</span><div className="book-rating">{book.rating ? <><Star size={12} fill="currentColor" />{book.rating.toFixed(1)}<span className="rating-count">({book.ratingsCount || 0})</span></> : <span className="rating-unrated">{t.onSale}</span>}<span className="book-price">{money(book.price)}</span></div></div>
  </article>;
}

function BookDetail({ book, t, language, saved, inCart, showMore, onMore, onClose, onCart, onBuy, onSave, onShare, reviews, reviewText, setReviewText, reviewRating, setReviewRating, onReview, onRelated, allBooks }: {
  book: Book; t: Record<string, string>; language: Language; saved: boolean; inCart: boolean; showMore: boolean; onMore: () => void; onClose: () => void; onCart: () => void; onBuy: () => void; onSave: () => void; onShare: () => void; reviews: Review[]; reviewText: string; setReviewText: (value: string) => void; reviewRating: number; setReviewRating: (value: number) => void; onReview: (event: React.FormEvent<HTMLFormElement>) => void; onRelated: (book: Book) => void; allBooks: Book[];
}) {
  const [tab, setTab] = useState<"about" | "reviews">("about");
  const [coverBroken, setCoverBroken] = useState(false);
  const discount = Math.round((1 - book.price / book.originalPrice) * 100);
  const description = book.description || `${book.title}${book.authors.length ? ` by ${book.authors.join(", ")}` : ""}. Discover this title from the live book catalog.`;
  const related = allBooks.filter((candidate) => candidate.id !== book.id && (candidate.categories.some((genre) => book.categories.includes(genre)) || candidate.authors.some((author) => book.authors.includes(author)))).slice(0, 4);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);
  return <div className="detail-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <article className="detail-sheet" role="dialog" aria-modal="true" aria-label={book.title}>
      <header className="detail-topbar"><button className="detail-back" onClick={onClose}><ArrowLeft size={17} />{t.home}</button><div className="detail-top-actions"><button className="icon-button" onClick={onShare} aria-label={t.share}><Share2 size={17} /></button><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button></div></header>
      <div className="detail-scroll"><div className="detail-overview">
        <div className="detail-cover-column"><div className="detail-cover"><img src={coverBroken || !book.cover ? fallbackCover(book.title) : book.cover} alt={`Cover of ${book.title}`} onError={() => setCoverBroken(true)} /><span className="detail-cover-glow" /></div>
          <div className="mobile-card"><div className="mobile-card-icon"><Share2 size={15} /></div><div><b>{t.mobileLink}</b><span>{t.shareHint}</span></div><button aria-label={t.share} onClick={onShare}><ArrowRight size={15} /></button><span className="qr-pattern" aria-hidden="true" /></div>
        </div>
        <div className="detail-info"><div className="detail-breadcrumb">{book.categories[0] || t.genres}<ChevronRight size={13} />{book.publishedYear || "—"}</div><div className="detail-title-line"><h1>{book.title}</h1><button className={`detail-favorite ${saved ? "favorite-active" : ""}`} onClick={onSave} aria-label={saved ? t.saved : t.save}><Heart size={19} fill={saved ? "currentColor" : "none"} /></button></div>
          <p className="detail-authors">{book.authors.join(", ") || "—"} <span>·</span> {book.publisher || t.publisher}</p>
          <div className="detail-stats"><span className="detail-rating"><Star size={15} fill="currentColor" />{book.rating?.toFixed(1) || "—"}</span><span>{book.ratingsCount ? `${new Intl.NumberFormat(language === "UZ" ? "uz-UZ" : language === "RU" ? "ru-RU" : "en-US").format(book.ratingsCount)} ${t.readers.toLowerCase()}` : t.readers}</span><span>{book.pages ? `${book.pages} ${t.pages.toLowerCase()}` : t.details}</span></div>
          <div className="price-panel"><div className="price-copy"><span>{t.onSale} <span className="stock-status"><i />{t.stock}: {book.stock}</span></span><strong>{money(book.price)}</strong><del>{money(book.originalPrice)}</del></div><span className="detail-discount">−{discount}%</span></div>
          <div className="detail-actions"><button className="primary-button" onClick={onCart}><ShoppingBag size={17} />{inCart ? t.bag : t.addCart}</button><button className="secondary-button" onClick={onBuy}>{t.buyNow}<ArrowRight size={16} /></button><button className="share-action" onClick={onShare}><Share2 size={16} /><span>{t.share}</span></button></div>
          <div className="detail-tabs"><button className={tab === "about" ? "detail-tab active" : "detail-tab"} onClick={() => setTab("about")}>{t.details}</button><button className={tab === "reviews" ? "detail-tab active" : "detail-tab"} onClick={() => setTab("reviews")}>{t.reviews}<span>{reviews.length}</span></button></div>
          {tab === "about" ? <div className="detail-body">
            <div className="synopsis"><h3>{t.synopsis}</h3><p className={showMore ? "" : "synopsis-clamp"}>{description}</p>{description.length > 160 && <button className="read-more" onClick={onMore}>{showMore ? t.less : t.more}<ChevronDown size={14} className={showMore ? "chevron-up" : ""} /></button>}</div>
            <div className="metadata-grid"><div><span>{t.author}</span><strong>{book.authors.join(", ") || "—"}</strong></div><div><span>{t.publisher}</span><strong>{book.publisher || "—"}</strong></div><div><span>{t.year}</span><strong>{book.publishedYear || "—"}</strong></div><div><span>{t.pages}</span><strong>{book.pages || "—"}</strong></div><div><span>{t.isbn}</span><strong>{book.isbn || "—"}</strong></div><div><span>{t.format}</span><strong>{book.pages ? "Paperback" : "Print"}</strong></div><div><span>{t.narrator}</span><strong>—</strong></div><div><span>{t.ageRating}</span><strong>—</strong></div><div className="metadata-genres"><span>{t.genres}</span><div className="genre-list">{book.categories.slice(0, 5).map((genre) => <span key={genre}>{genre}</span>)}</div></div></div>
            <div className="faq-section"><h3><CircleHelp size={17} />{t.questions}</h3><details><summary>{t.q1}<ChevronDown size={15} /></summary><p>{t.a1}</p></details><details><summary>{t.q2}<ChevronDown size={15} /></summary><p>{t.a2}</p></details></div>
          </div> : <div className="review-section"><form className="review-form" onSubmit={onReview}><h3>{t.writeReview}</h3><div className="rating-input">{[1, 2, 3, 4, 5].map((score) => <button key={score} type="button" aria-label={`${score} stars`} onClick={() => setReviewRating(score)}><Star size={18} fill={score <= reviewRating ? "currentColor" : "none"} /></button>)}</div><textarea value={reviewText} onChange={(event) => setReviewText(event.target.value)} placeholder={t.writeReview} required rows={3} /><button className="primary-button review-submit" type="submit">{t.submitReview}<Send size={14} /></button></form>
              {reviews.length ? reviews.map((review) => <article className="review-card" key={review.id}><div className="review-avatar">{initials(review.userName)}</div><div><strong>{review.userName}</strong><span className="review-stars">{Array.from({ length: review.rating }, (_, i) => <Star size={11} fill="currentColor" key={i} />)}</span><p>{review.text}</p></div></article>) : <p className="muted-empty">{t.reviews} · 0</p>}</div>}
        </div>
      </div>
      {related.length > 0 && <section className="related-section"><div className="related-heading"><div><div className="eyebrow"><span className="eyebrow-dot" />{t.popular}</div><h2>{t.related}</h2></div><button className="related-next" aria-label="More books" onClick={() => document.querySelector(".related-books")?.scrollBy({ left: 250, behavior: "smooth" })}><ArrowRight size={16} /></button></div><div className="related-books">{related.map((item) => <button className="related-card" key={item.id} onClick={() => onRelated(item)}><img src={item.cover || fallbackCover(item.title)} alt="" onError={(event) => { event.currentTarget.src = fallbackCover(item.title); }} /><span><b>{item.title}</b><small>{item.authors[0] || "—"}</small><strong>{money(item.price)}</strong></span></button>)}</div></section>}
      <footer className="detail-footer"><span>kitob.</span><span>{t.footer}</span><span><MoreHorizontal size={17} /></span></footer>
      </div>
    </article>
  </div>;
}
