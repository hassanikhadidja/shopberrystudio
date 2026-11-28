export type Product = {
  id: number;
  t: string;
  r: string;
  p: number;
  o: number;
  e: string;
  c: string;
  b?: boolean;
  imgs?: string[];
  files?: ProductFile[];
  code?: string;
  pdf?: number;
  tags?: string[];
  d?: string;
  /** Point lists shown in the full description. */
  included?: string[];
  perfect?: string[];
  benefits?: string[];
  cu?: boolean;
  added?: number;
};

export type ProductFile = {
  id: string;
  name: string;
  kind: string;
  source: "device" | "github";
  href: string;
  size?: number;
};

export type User = {
  n: string;
  e: string;
  r?: string;
  h: string;
  o?: number;
  g?: number;
  _id?: string;
  joined?: number;
};

export type Review = {
  id?: string;
  i: number;
  s: number;
  t: string;
  d: string;
  n?: string;
  im?: string[];
};

export type Purchase = { i: number; ts: number };

export type Message = { f: "o" | "u"; t: string; ts: number };

export type HelpRequest = {
  id: string;
  kind: "help" | "forgot";
  subject: string;
  message: string;
  email?: string;
  ts: number;
};

export type Persist = {
  notif: boolean;
  msgs: Message[];
  threads: Record<string, Message[]>;
  reviews: Review[];
  purchases: Purchase[];
  custom: Product[];
  users: User[];
  me: { n: string; e: string } | null;
  seed?: number;
  removed: number[];
  edits: Record<string, Partial<Product>>;
  requests: HelpRequest[];
};

export type ProductDraft = {
  code: string;
  name: string;
  price: string;
  discountOn: boolean;
  discount: string;
  description: string;
  /** One point per line. */
  included: string;
  perfect: string;
  benefits: string;
  pdfs: string;
  tags: string;
  bestseller: boolean;
  images: string[];
  files: ProductFile[];
};

/** Shown only when `error` or `notice` is set. Other confirmations from buttons stay silent. */
export type Toast = { id: number; message: string; go?: string; error?: boolean; notice?: boolean };

export type AppState = {
  route: string;
  products: Product[];
  cart: number[];
  fav: Record<string, 1>;
  tab: "foryou" | "new";
  more: Record<string, true>;
  query: string;
  productId: number;
  session: Persist;
  dashTab: "overview" | "products" | "users" | "discussions" | "reviews" | "help";
  userFilter: "All" | "Admin" | "Client";
  formOpen: boolean;
  editId: number;
  userFormOpen: boolean;
  editEmail: string;
  discussEmail: string;
  toast: Toast | null;
  googleOpen: boolean;
  confirmKey: string;
  scroll: number;
  /** Set when Help and support is opened from a specific link, e.g. "Forgot password". */
  supportTopic: "" | "forgot";
};
