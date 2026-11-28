import { CATALOG } from "./catalog";
import type { Message, Persist, Product, ProductDraft, Purchase, User } from "./types";

export const DAY = 864e5;

/** Bump this to drop saved demo products, users, reviews and orders from the browser. */
const DATA_VERSION = 2;

export const ADMIN_EMAIL = "khadidja.khaoila.hassani@gmail.com";

export function money(value: number) {
  return `$${value.toFixed(2)}`;
}

export function ago(ts: number) {
  const days = Math.floor((Date.now() - ts) / DAY);
  return days < 1 ? "Today" : `${days} days ago`;
}

export function isEmail(value: string) {
  return /^\S+@\S+\.\S+$/.test(value);
}

export function reviewId() {
  return `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function productCode(id: number) {
  return `BS-${`00${id}`.slice(-3)}`;
}

export function sold(product: Product, purchases: Purchase[]) {
  return purchases.filter((order) => order.i === product.id).length;
}

export function findProduct(products: Product[], id: number): Product {
  return (
    products.find((product) => product.id === id) ?? {
      id,
      t: "Removed product",
      e: "📦",
      c: "linear-gradient(160deg,#ccc,#999)",
      p: 0,
      o: 0,
      r: "-",
    }
  );
}

export function freshMessages(messages: Message[]) {
  const now = Date.now();
  const kept = messages.filter((message) => now - message.ts < 3 * DAY);
  if (kept.length === messages.length && kept.length) return messages;
  if (kept.length) return kept;
  return [
    {
      f: "o" as const,
      t: "Hi! Welcome to Berry Studio. Ask me anything about our printables.",
      ts: now,
    },
  ];
}

export function threadMessages(threads: Record<string, Message[]>, email: string) {
  return freshMessages(threads[email] ?? []);
}

export function withThread(
  threads: Record<string, Message[]>,
  email: string,
  messages: Message[],
): Record<string, Message[]> {
  return { ...threads, [email]: messages };
}

export function defaultSession(): Persist {
  return {
    notif: true,
    msgs: [],
    threads: {},
    reviews: [],
    purchases: [],
    custom: [],
    users: [],
    me: null,
    removed: [],
    edits: {},
    requests: [],
  };
}

export function normalizeSession(raw: Partial<Persist> | null): Persist {
  const base = defaultSession();
  // Older saves held the demo catalog, sample orders and sample people.
  if (!raw || raw.seed !== DATA_VERSION) {
    return { ...base, seed: DATA_VERSION };
  }

  const users = Array.isArray(raw.users) ? raw.users.filter((user) => user && user.e && user.n) : [];
  const threads =
    raw.threads && typeof raw.threads === "object" && !Array.isArray(raw.threads)
      ? { ...raw.threads }
      : {};

  const session: Persist = {
    notif: raw.notif !== false,
    msgs: raw.msgs ?? [],
    threads,
    reviews: (raw.reviews ?? []).map((review, index) =>
      review.id ? review : { ...review, id: `legacy-${index}` },
    ),
    purchases: raw.purchases ?? [],
    custom: raw.custom ?? [],
    users,
    me: raw.me ?? null,
    seed: raw.seed,
    removed: raw.removed ?? [],
    edits: raw.edits ?? {},
    requests: Array.isArray(raw.requests) ? raw.requests.filter((item) => item && item.id && item.message) : [],
  };

  const now = Date.now();
  session.users = session.users.map((user) => (user.joined ? user : { ...user, joined: now }));
  session.custom = session.custom.map((product) => (product.added ? product : { ...product, added: now }));

  if (session.me?.e && session.msgs.length && !(session.me.e in session.threads)) {
    session.threads = withThread(session.threads, session.me.e, session.msgs);
  }

  return session;
}

export function buildProducts(session: Persist) {
  const removed = new Set(session.removed);
  const catalog = CATALOG.map((product) => {
    const edited = session.edits[String(product.id)];
    return { ...product, code: product.code ?? productCode(product.id), ...edited };
  });
  const custom = session.custom.map((product) => ({ ...product, cu: true }));
  return [...catalog, ...custom].filter((product) => !removed.has(product.id));
}

export async function hashPassword(password: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
  return [...new Uint8Array(digest)].map((value) => (`0${value.toString(16)}`).slice(-2)).join("");
}

export function googleName(email: string) {
  return email
    .split("@")[0]
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function splitTags(value: string) {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

/** One point per line. Empty lines are dropped. */
export function splitLines(value: string) {
  return value
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s*•★-]+/, "").trim())
    .filter(Boolean);
}

export function draftToProduct(draft: ProductDraft): { error: string } | { fields: Partial<Product> } {
  const code = draft.code.trim();
  const name = draft.name.trim();
  const price = Number.parseFloat(draft.price);
  if (!code || !name || !(price > 0)) return { error: "Code, name and price are required" };
  if (draft.discountOn) {
    const discount = Number.parseFloat(draft.discount);
    if (!(discount > 0 && discount < price)) {
      return { error: "Discount price must be lower than the price" };
    }
    return {
      fields: {
        code,
        t: name,
        p: discount,
        o: price,
        d: draft.description.trim(),
        included: splitLines(draft.included),
        perfect: splitLines(draft.perfect),
        benefits: splitLines(draft.benefits),
        pdf: Number.parseInt(draft.pdfs, 10) || 0,
        tags: splitTags(draft.tags),
        b: draft.bestseller,
        imgs: draft.images,
        files: draft.files,
      },
    };
  }
  return {
    fields: {
      code,
      t: name,
      p: price,
      o: 0,
      d: draft.description.trim(),
      included: splitLines(draft.included),
      perfect: splitLines(draft.perfect),
      benefits: splitLines(draft.benefits),
      pdf: Number.parseInt(draft.pdfs, 10) || 0,
      tags: splitTags(draft.tags),
      b: draft.bestseller,
      imgs: draft.images,
      files: draft.files,
    },
  };
}

/** Role of the signed-in user, or null for guests. Accounts without a role are clients. */
export function isAdminEmail(email: string) {
  return email.trim().toLowerCase() === ADMIN_EMAIL;
}

export function currentRole(session: Persist): "Admin" | "Client" | null {
  if (!session.me) return null;
  if (isAdminEmail(session.me.e)) return "Admin";
  const user = session.users.find((item) => item.e === session.me?.e);
  return user?.r === "Admin" ? "Admin" : "Client";
}

export function adminCount(users: User[]) {
  return users.filter((user) => user.r === "Admin").length;
}

export function loyaltyPoints(products: Product[], purchases: Purchase[]) {
  return purchases.reduce((total, order) => total + Math.round(findProduct(products, order.i).p * 10), 0);
}
