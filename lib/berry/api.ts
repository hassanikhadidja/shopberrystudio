import type { Message, Product, ProductDraft, Purchase, Review, User } from "./types";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://shopberrystudio-backend-w4nk.vercel.app"
).replace(/\/$/, "");

const TOKEN_KEY = "bs_token";

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export function apiConfigured() {
  return Boolean(API_URL);
}

type ApiError = { msg?: string; message?: string };

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as T & ApiError;
  if (!res.ok) {
    throw new Error(data.msg || data.message || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchProducts(): Promise<Product[]> {
  return request<Product[]>("/product/");
}

export async function loginRequest(email: string, password: string) {
  return request<{ token: string; user: User & { favorites?: number[]; notif?: boolean }; msg: string }>(
    "/user/login",
    { method: "POST", body: JSON.stringify({ email, password }) },
  );
}

export async function registerRequest(name: string, email: string, password: string) {
  return request<{ token: string; user: User & { favorites?: number[]; notif?: boolean }; msg: string }>(
    "/user/register",
    { method: "POST", body: JSON.stringify({ name, email, password }) },
  );
}

/** Sends the Google ID token; the backend verifies it and returns our own JWT + user. */
export async function googleRequest(credential: string) {
  return request<{ token: string; user: User & { favorites?: number[]; notif?: boolean }; msg: string }>(
    "/user/google",
    { method: "POST", body: JSON.stringify({ credential }) },
  );
}

export async function currentUserRequest() {
  return request<User & { favorites?: number[]; notif?: boolean; _id?: string }>("/user/getcurrentuser");
}

export async function fetchUsers(): Promise<(User & { _id?: string })[]> {
  return request<(User & { _id?: string })[]>("/user/");
}

export async function checkoutRequest(productIds: number[]) {
  return request<{ msg: string; purchases: Purchase[] }>("/order/", {
    method: "POST",
    body: JSON.stringify({ items: productIds.map((id) => ({ productId: id, quantity: 1 })) }),
  });
}

export async function fetchPurchases() {
  return request<{ purchases: Purchase[] }>("/order/mine");
}

/** Backend reviews carry `_id`; the app uses `id` as a string. */
export function toReview(raw: Review & { _id?: string }): Review {
  return { ...raw, id: raw.id ?? (raw._id ? String(raw._id) : undefined) };
}

export async function fetchReviews(productId?: number) {
  const q = productId != null ? `?productId=${productId}` : "";
  const list = await request<(Review & { _id?: string })[]>(`/review/${q}`);
  return list.map(toReview);
}

/** Admin only. */
export async function updateReviewRequest(id: string, changes: { rating: number; text: string; name: string }) {
  const res = await request<{ review: Review & { _id?: string } }>(`/review/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
  return toReview(res.review);
}

/** Admin only. */
export async function deleteReviewRequest(id: string) {
  return request<{ msg: string }>(`/review/${id}`, { method: "DELETE" });
}

export async function addReviewRequest(
  productId: number,
  rating: number,
  text: string,
  name: string | undefined,
  images: string[],
) {
  // Without a name the server uses the signed-in user's name.
  const res = await request<{ review: Review & { _id?: string } }>("/review/", {
    method: "POST",
    body: JSON.stringify({ productId, rating, text, name, images }),
  });
  return { review: toReview(res.review) };
}

export async function fetchMessages() {
  return request<Message[]>("/message/");
}

export async function sendMessageRequest(text: string) {
  return request<{ message: Message; msg: string }>("/message/", {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

export async function toggleFavoriteRequest(productId: number) {
  return request<{ favorites: number[] }>(`/user/me/favorites/${productId}`, { method: "POST" });
}

export async function setNotificationsRequest(notif: boolean) {
  return request<{ notif: boolean }>("/user/me/notifications", {
    method: "PATCH",
    body: JSON.stringify({ notif }),
  });
}

export async function createProductRequest(draft: ProductDraft) {
  const body = {
    title: draft.name,
    code: draft.code,
    price: Number(draft.discountOn ? draft.discount || draft.price : draft.price),
    originalPrice: draft.discountOn ? Number(draft.price) : 0,
    description: draft.description,
    included: draft.included,
    perfect: draft.perfect,
    benefits: draft.benefits,
    pdfCount: Number(draft.pdfs) || 0,
    tags: draft.tags,
    bestseller: draft.bestseller,
    images: draft.images,
    files: draft.files,
    custom: true,
  };
  return request<{ product: Product }>("/product/", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateProductRequest(id: number, draft: ProductDraft) {
  const body = {
    title: draft.name,
    code: draft.code,
    price: Number(draft.discountOn ? draft.discount || draft.price : draft.price),
    originalPrice: draft.discountOn ? Number(draft.price) : 0,
    description: draft.description,
    included: draft.included,
    perfect: draft.perfect,
    benefits: draft.benefits,
    pdfCount: Number(draft.pdfs) || 0,
    tags: draft.tags,
    bestseller: draft.bestseller,
    keepImgs: draft.images,
    files: draft.files,
  };
  return request<{ product: Product }>(`/product/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function deleteProductRequest(id: number) {
  return request<{ msg: string }>(`/product/${id}`, { method: "DELETE" });
}

export async function adminAddUserRequest(name: string, email: string, password: string, role: string) {
  return request<{ user: User }>("/user/admin", {
    method: "POST",
    body: JSON.stringify({ name, email, password, role }),
  });
}

export async function updateUserRequest(
  id: string,
  data: { role?: string; password?: string; name?: string; notif?: boolean },
) {
  return request<{ user: User }>(`/user/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteUserRequest(id: string) {
  return request<{ msg: string }>(`/user/${id}`, { method: "DELETE" });
}

export async function fetchDashboardStats() {
  return request<{
    moneyReceived: number;
    topSellers: { id: number; title: string; sold: number; revenue: number; emoji: string }[];
    weekSales: number[];
    monthSales: number[];
  }>("/order/dashboard");
}

export { API_URL };
