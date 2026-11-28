import type { Persist } from "./types";

export function loadSession(): Partial<Persist> | null {
  try {
    const raw = localStorage.getItem("bs");
    return raw ? (JSON.parse(raw) as Partial<Persist>) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Persist) {
  try {
    localStorage.setItem("bs", JSON.stringify(session));
  } catch {
    /* demo storage can fail in private mode */
  }
}

export function loadCart() {
  try {
    const raw = JSON.parse(localStorage.getItem("cart") || "[]") as unknown[];
    return raw.map((id) => Number(id)).filter((id) => Number.isFinite(id));
  } catch {
    return [];
  }
}

export function saveCart(cart: number[]) {
  try {
    localStorage.setItem("cart", JSON.stringify(cart));
  } catch {
    /* ignore quota errors */
  }
}

export function loadFav() {
  try {
    const raw = JSON.parse(localStorage.getItem("fav") || "{}") as Record<string, number>;
    const fav: Record<string, 1> = {};
    Object.keys(raw).forEach((key) => {
      if (raw[key]) fav[key] = 1;
    });
    return fav;
  } catch {
    return {};
  }
}

export function saveFav(fav: Record<string, 1>) {
  try {
    localStorage.setItem("fav", JSON.stringify(fav));
  } catch {
    /* ignore quota errors */
  }
}
