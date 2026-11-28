"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { SUB_ROUTES } from "@/lib/berry/catalog";
import {
  adminCount,
  buildProducts,
  draftToProduct,
  freshMessages,
  googleName,
  hashPassword,
  isAdminEmail,
  isEmail,
  normalizeSession,
  reviewId,
  threadMessages,
  withThread,
} from "@/lib/berry/model";
import {
  addReviewRequest,
  createProductRequest,
  deleteProductRequest,
  deleteReviewRequest,
  fetchProducts,
  fetchReviews,
  fetchUsers,
  getToken,
  googleRequest,
  loginRequest,
  setToken,
  toReview,
  updateProductRequest,
  updateReviewRequest,
  updateUserRequest,
} from "@/lib/berry/api";
import { notifyOwner } from "@/lib/berry/notify";
import { googleConfigured } from "@/lib/berry/google";
import {
  openPaddleCheckout,
  paddleConfigured,
  productIdsFromCheckout,
} from "@/lib/berry/paddle";
import { loadCart, loadFav, loadSession, saveCart, saveFav, saveSession } from "@/lib/berry/storage";
import type { AppState, Message, Product, ProductDraft, User } from "@/lib/berry/types";

const KNOWN = new Set([
  "home",
  "browse",
  "cart",
  "account",
  "product",
  "fav",
  "search",
  "terms",
  "privacy",
  ...SUB_ROUTES,
]);

function normalize(hash: string) {
  return KNOWN.has(hash) ? hash : "home";
}

type ScrollMode = "top" | "bottom" | "keep";

type BerryApi = AppState & {
  ready: boolean;
  go: (route: string) => void;
  openProduct: (id: number) => void;
  setTab: (tab: "foryou" | "new") => void;
  toggleFav: (id: number) => void;
  addToCart: (id: number, buyNow?: boolean) => void;
  removeFromCart: (index: number) => void;
  checkout: () => Promise<void>;
  completeCheckout: (productIds: number[]) => void;
  search: (value: string) => void;
  showMore: (key: string) => void;
  share: () => void;
  back: () => void;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string, confirm: string) => Promise<void>;
  logout: () => void;
  setGoogleOpen: (open: boolean) => void;
  openForgotPassword: () => void;
  continueGoogle: (email: string) => void;
  signInWithGoogle: (credential: string) => Promise<void>;
  sendMessage: (text: string) => void;
  toggleNotifications: () => void;
  mailSupport: (subject: string, message: string) => void;
  submitForgotPassword: (email: string) => void;
  removeRequest: (id: string) => void;
  download: () => void;
  mailDownload: (name: string) => void;
  addReview: (itemId: number, rating: number, text: string, name: string, images: string[]) => void;
  setDashTab: (tab: AppState["dashTab"]) => void;
  setUserFilter: (filter: AppState["userFilter"]) => void;
  toggleProductForm: () => void;
  editProduct: (id: number) => void;
  saveProduct: (draft: ProductDraft) => void;
  deleteProduct: (id: number) => void;
  toggleUserForm: () => void;
  toggleEditUser: (email: string) => void;
  addUser: (name: string, email: string, password: string, role: string) => Promise<void>;
  saveUser: (email: string, role: string, password: string) => Promise<void>;
  removeUser: (email: string) => void;
  saveReview: (id: string, changes: { rating: number; text: string; name: string }) => void;
  deleteReview: (id: string) => void;
  openDiscussion: (email: string) => void;
  closeDiscussion: () => void;
  replyDiscussion: (email: string, text: string) => void;
  say: (message: string, go?: string) => void;
  notify: (message: string) => void;
};

function refreshInbox(session: AppState["session"]): AppState["session"] {
  const email = session.me?.e;
  if (!email) {
    return { ...session, msgs: freshMessages(session.msgs) };
  }
  const msgs = threadMessages(session.threads, email);
  return { ...session, msgs, threads: withThread(session.threads, email, msgs) };
}

function appendThread(
  session: AppState["session"],
  email: string,
  message: Message,
  syncInbox = false,
): AppState["session"] {
  const msgs = [...threadMessages(session.threads, email), message];
  const threads = withThread(session.threads, email, msgs);
  if (syncInbox || session.me?.e === email) {
    return { ...session, threads, msgs };
  }
  return { ...session, threads };
}

const BerryContext = createContext<BerryApi | null>(null);

function persist(state: AppState) {
  saveSession(state.session);
  saveCart(state.cart);
  saveFav(state.fav);
}

function atRoute(state: AppState, route: string, extra: Partial<AppState> = {}): AppState {
  const session = route === "messages" ? refreshInbox(state.session) : state.session;
  // The support topic lasts only while Help and support is open.
  const supportTopic = route === "support" ? (extra.supportTopic ?? state.supportTopic) : "";
  return {
    ...state,
    ...extra,
    route,
    session,
    supportTopic,
    more: extra.more ?? {},
    scroll: state.scroll + 1,
  };
}

export function BerryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const scrollMode = useRef<ScrollMode>("top");
  const confirmTimer = useRef<number | null>(null);

  function commit(recipe: (current: AppState) => AppState) {
    setState((current) => (current ? recipe(current) : current));
  }

  function notify(message: string) {
    commit((current) => ({
      ...current,
      toast: { id: Date.now(), message, notice: true },
    }));
  }

  function say(message: string, go?: string) {
    commit((current) => ({
      ...current,
      toast: { id: Date.now(), message, go, error: true },
    }));
  }

  useEffect(() => {
    const session = normalizeSession(loadSession());
    const products = buildProducts(session);
    // Cart ids are pruned once the server list arrives (see below), so a server-only product is not lost here.
    const cart = loadCart();
    const route = normalize(window.location.hash.slice(1) || "home");
    const next: AppState = {
      route,
      products,
      cart,
      fav: loadFav(),
      tab: "foryou",
      more: {},
      query: "",
      productId: 3,
      session: route === "messages" ? refreshInbox(session) : session,
      dashTab: "overview",
      userFilter: "All",
      formOpen: false,
      editId: 0,
      userFormOpen: false,
      editEmail: "",
      discussEmail: "",
      toast: null,
      googleOpen: false,
      confirmKey: "",
      scroll: 1,
      supportTopic: "",
    };
    setState(next);

    // The server is the source of truth for products and reviews.
    // If it cannot be reached, the local sample copy stays on screen.
    let alive = true;
    Promise.all([fetchProducts(), fetchReviews()])
      .then(([remoteProducts, remoteReviews]) => {
        if (!alive) return;
        setState((current) =>
          current
            ? {
                ...current,
                products: remoteProducts,
                cart: current.cart.filter((id) => remoteProducts.some((product) => product.id === id)),
                session: { ...current.session, reviews: remoteReviews },
              }
            : current,
        );
      })
      .catch(() => {
        /* offline: keep the local copy */
      });

    function onHash() {
      scrollMode.current = "top";
      const nextRoute = normalize(window.location.hash.slice(1) || "home");
      setState((current) => (current ? atRoute(current, nextRoute) : current));
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setState((current) => (current ? { ...current, googleOpen: false } : current));
      }
    }

    window.addEventListener("hashchange", onHash);
    window.addEventListener("keydown", onKey);
    return () => {
      alive = false;
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    persist(state);
  }, [state]);

  useEffect(() => {
    if (!state) return;
    if (scrollMode.current === "keep") return;
    if (scrollMode.current === "bottom") {
      window.scrollTo(0, document.body.scrollHeight);
      scrollMode.current = "top";
      return;
    }
    window.scrollTo(0, 0);
  }, [state?.scroll]);

  useEffect(() => {
    if (!state?.toast) return;
    const timeout = window.setTimeout(() => {
      setState((current) => (current ? { ...current, toast: null } : current));
    }, state.toast.go ? 3200 : 1800);
    return () => window.clearTimeout(timeout);
  }, [state?.toast]);

  const api = useMemo<BerryApi | null>(() => {
    if (!state) return null;

    function go(route: string) {
      scrollMode.current = "top";
      const next = normalize(route);
      const hash = window.location.hash.slice(1) || "home";
      if (normalize(hash) === next) {
        commit((current) => atRoute(current, next));
        return;
      }
      window.location.hash = next;
    }

    function askConfirm(key: string) {
      if (state && state.confirmKey === key) {
        if (confirmTimer.current) window.clearTimeout(confirmTimer.current);
        commit((current) => ({ ...current, confirmKey: "" }));
        return true;
      }
      if (confirmTimer.current) window.clearTimeout(confirmTimer.current);
      commit((current) => ({ ...current, confirmKey: key }));
      confirmTimer.current = window.setTimeout(() => {
        setState((current) => (current ? { ...current, confirmKey: "" } : current));
      }, 3000);
      return false;
    }

    function finishSignIn(address: string, name: string, message: string, role?: string, accountId?: string) {
      const assigned = isAdminEmail(address) ? "Admin" : role;
      scrollMode.current = "top";
      commit((current) => {
        const known = current.session.users.some((item) => item.e === address);
        const users = known
          ? current.session.users.map((item) =>
              item.e === address
                ? { ...item, ...(assigned ? { r: assigned } : {}), ...(accountId ? { _id: accountId } : {}) }
                : item,
            )
          : [
              ...current.session.users,
              {
                n: name.trim() || googleName(address),
                e: address,
                h: "",
                g: 1,
                joined: Date.now(),
                ...(assigned ? { r: assigned } : {}),
                ...(accountId ? { _id: accountId } : {}),
              },
            ];
        const user = users.find((item) => item.e === address);
        return atRoute(
          {
            ...current,
            googleOpen: false,
            session: { ...current.session, users, me: { n: user?.n ?? address, e: address } },
            toast: { id: Date.now(), message: user && name ? `${message}, ${user.n}` : message },
          },
          "account",
        );
      });
      window.location.hash = "account";
    }

    function finishPaidOrder(productIds: number[]) {
      if (!productIds.length) return;
      scrollMode.current = "top";
      const stamp = Date.now();
      commit((current) =>
        atRoute(
          {
            ...current,
            cart: [],
            session: {
              ...current.session,
              purchases: [
                ...current.session.purchases,
                ...productIds.map((id) => ({ i: id, ts: stamp })),
              ],
            },
            toast: { id: Date.now(), message: "Payment received via Paddle" },
          },
          "purchases",
        ),
      );
      if ((window.location.hash.slice(1) || "home") !== "purchases") window.location.hash = "purchases";
    }

    return {
      ...state,
      ready: true,
      say,
      notify,
      go,
      openProduct(id: number) {
        scrollMode.current = "top";
        commit((current) => atRoute(current, "product", { productId: id }));
        if ((window.location.hash.slice(1) || "home") !== "product") window.location.hash = "product";
      },
      setTab(tab) {
        scrollMode.current = "top";
        commit((current) => ({ ...current, tab, scroll: current.scroll + 1 }));
      },
      toggleFav(id: number) {
        const key = String(id);
        const had = Boolean(state.fav[key]);
        commit((current) => {
          const fav = { ...current.fav };
          if (fav[key]) delete fav[key];
          else fav[key] = 1;
          return {
            ...current,
            fav,
            toast: {
              id: Date.now(),
              message: had ? "Removed from favorites" : "Saved to favorites",
              go: had ? undefined : "fav",
            },
          };
        });
      },
      addToCart(id: number, buyNow = false) {
        const exists = state.cart.includes(id);
        if (exists && !buyNow) return;
        scrollMode.current = "top";
        commit((current) => {
          const cart = current.cart.includes(id) ? current.cart : [...current.cart, id];
          if (buyNow) return atRoute({ ...current, cart }, "cart");
          return { ...current, cart, scroll: current.scroll + 1 };
        });
        if (buyNow && (window.location.hash.slice(1) || "home") !== "cart") window.location.hash = "cart";
      },
      removeFromCart(index: number) {
        scrollMode.current = "top";
        commit((current) => ({
          ...current,
          cart: current.cart.filter((_, item) => item !== index),
          scroll: current.scroll + 1,
        }));
      },
      async checkout() {
        if (!state.cart.length) {
          say("Your cart is empty");
          return;
        }
        if (!paddleConfigured()) {
          say("Paddle is not configured yet. Add your Paddle keys to .env");
          return;
        }

        const items = state.cart
          .map((id) => {
            const product = state.products.find((item) => item.id === id);
            if (!product) return null;
            return { id: product.id, name: product.t, price: product.p, quantity: 1 };
          })
          .filter((item): item is { id: number; name: string; price: number; quantity: number } => Boolean(item));

        if (!items.length) {
          say("No valid products in your cart");
          return;
        }

        const pendingIds = items.map((item) => item.id);
        try {
          await openPaddleCheckout({
            items,
            email: state.session.me?.e,
            onComplete(data) {
              const purchased = productIdsFromCheckout(data, pendingIds);
              finishPaidOrder(purchased.length ? purchased : pendingIds);
            },
          });
        } catch (error) {
          say(error instanceof Error ? error.message : "Paddle checkout failed");
        }
      },
      completeCheckout(productIds: number[]) {
        finishPaidOrder(productIds);
      },
      search(value: string) {
        const query = value.trim();
        if (!query) return;
        scrollMode.current = "top";
        commit((current) => atRoute(current, "search", { query }));
        if ((window.location.hash.slice(1) || "home") !== "search") window.location.hash = "search";
      },
      showMore(key: string) {
        commit((current) => ({ ...current, more: { ...current.more, [key]: true } }));
      },
      async share() {
        const url = window.location.href;
        if (navigator.share) {
          try {
            await navigator.share({ title: "Berry Studio", url });
          } catch {
            /* user dismissed the share sheet */
          }
          return;
        }
        try {
          await navigator.clipboard.writeText(url);
          notify("Link copied");
        } catch {
          say("Could not copy");
        }
      },
      back() {
        if (window.history.length > 1) window.history.back();
        else go("home");
      },
      async login(email: string, password: string) {
        const address = email.trim().toLowerCase();
        if (!address || !password) {
          say("Enter your email and password");
          return;
        }
        // Backend first: it holds the real accounts and roles (including admins).
        let backendError = "";
        try {
          const { token, user } = await loginRequest(address, password);
          setToken(token);
          finishSignIn(user.e, user.n, "Welcome back", user.r, user._id);
          return;
        } catch (error) {
          backendError = error instanceof Error ? error.message : "";
        }

        // Fallback: accounts that only exist in this browser.
        const user = state.session.users.find((item) => item.e === address);
        if (!user) {
          say(backendError || "No account with this email");
          return;
        }
        const hashed = await hashPassword(password);
        if (!user.h || hashed !== user.h) {
          say(backendError || "Wrong password");
          return;
        }
        scrollMode.current = "top";
        commit((current) =>
          atRoute(
            {
              ...current,
              session: { ...current.session, me: { n: user.n, e: user.e } },
              toast: { id: Date.now(), message: `Welcome back, ${user.n}` },
            },
            "account",
          ),
        );
        window.location.hash = "account";
      },
      async signup(name: string, email: string, password: string, confirm: string) {
        const fullName = name.trim();
        const address = email.trim().toLowerCase();
        if (!fullName) return say("Enter your name");
        if (!isEmail(address)) return say("Enter a valid email");
        if (password.length < 6) return say("Password needs 6 characters or more");
        if (password !== confirm) return say("Passwords do not match");
        if (state.session.users.some((user) => user.e === address)) return say("This email already has an account");
        const hashed = await hashPassword(password);
        const user: User = { n: fullName, e: address, h: hashed, joined: Date.now() };
        notifyOwner({ type: "register", name: fullName, email: address });
        scrollMode.current = "top";
        commit((current) =>
          atRoute(
            {
              ...current,
              session: {
                ...current.session,
                users: [...current.session.users, user],
                me: { n: fullName, e: address },
              },
              toast: { id: Date.now(), message: "Account created" },
            },
            "account",
          ),
        );
        window.location.hash = "account";
      },
      logout() {
        scrollMode.current = "top";
        commit((current) =>
          atRoute(
            {
              ...current,
              session: { ...current.session, me: null },
              toast: { id: Date.now(), message: "Logged out" },
            },
            current.route,
          ),
        );
      },
      openForgotPassword() {
        scrollMode.current = "top";
        commit((current) => atRoute(current, "support", { supportTopic: "forgot" }));
        if ((window.location.hash.slice(1) || "home") !== "support") window.location.hash = "support";
      },
      setGoogleOpen(open: boolean) {
        commit((current) => ({ ...current, googleOpen: open }));
      },
      continueGoogle(email: string) {
        if (googleConfigured()) {
          say("Use the Google button to sign in");
          return;
        }
        const address = email.trim().toLowerCase();
        if (!isEmail(address)) {
          say("Enter a valid email");
          return;
        }
        finishSignIn(address, "", "Signed in with Google (demo)");
      },
      async signInWithGoogle(credential: string) {
        try {
          const { token, user } = await googleRequest(credential);
          setToken(token);
          finishSignIn(user.e, user.n, "Signed in with Google", user.r, user._id);
        } catch (error) {
          say(error instanceof Error ? error.message : "Google sign-in failed");
        }
      },
      sendMessage(text: string) {
        const value = text.trim();
        if (!value) return;
        notifyOwner({
          type: "message",
          name: state.session.me?.n,
          email: state.session.me?.e,
          message: value,
        });
        scrollMode.current = "bottom";
        commit((current) => {
          const message: Message = { f: "u", t: value, ts: Date.now() };
          const email = current.session.me?.e;
          const session = email
            ? appendThread(current.session, email, message, true)
            : {
                ...current.session,
                msgs: [...freshMessages(current.session.msgs), message],
              };
          return atRoute(
            {
              ...current,
              session,
              toast: { id: Date.now(), message: "Sent. Expect a reply in about 2 hours" },
            },
            "messages",
          );
        });
      },
      toggleNotifications() {
        scrollMode.current = "top";
        commit((current) =>
          atRoute(
            {
              ...current,
              session: { ...current.session, notif: !current.session.notif },
            },
            "notifications",
          ),
        );
      },
      mailSupport(subject: string, message: string) {
        const text = message.trim();
        if (!text) {
          say("Write a message");
          return;
        }
        notifyOwner({
          type: "message",
          name: state.session.me?.n,
          email: state.session.me?.e,
          subject: subject.trim() || "Support request",
          message: text,
        });
        scrollMode.current = "keep";
        commit((current) => ({
          ...current,
          session: {
            ...current.session,
            requests: [
              {
                id: reviewId(),
                kind: "help",
                subject: subject.trim() || "Support request",
                message: text,
                ts: Date.now(),
              },
              ...current.session.requests,
            ],
          },
          toast: { id: Date.now(), message: "Sent. We'll get back to you." },
        }));
      },
      submitForgotPassword(email: string) {
        const address = email.trim().toLowerCase();
        if (!isEmail(address)) {
          say("Enter the email address on your account");
          return;
        }
        scrollMode.current = "keep";
        commit((current) => ({
          ...current,
          session: {
            ...current.session,
            requests: [
              {
                id: reviewId(),
                kind: "forgot",
                subject: "Forgot password",
                email: address,
                message: address,
                ts: Date.now(),
              },
              ...current.session.requests,
            ],
          },
          toast: { id: Date.now(), message: "Request sent. We'll help you reset your password." },
        }));
      },
      removeRequest(id: string) {
        if (!askConfirm(`req:${id}`)) return;
        scrollMode.current = "keep";
        commit((current) => ({
          ...current,
          session: {
            ...current.session,
            requests: current.session.requests.filter((item) => item.id !== id),
          },
          toast: { id: Date.now(), message: "Request removed" },
        }));
      },
      download() {},
      mailDownload(name: string) {
        const link = document.createElement("a");
        link.href = `mailto:?subject=${encodeURIComponent(`My download: ${name}`)}&body=${encodeURIComponent(`Here is my file: ${name}`)}`;
        link.click();
      },
      addReview(itemId, rating, text, name, images) {
        const value = text.trim();
        if (!value) {
          say("Please write a review");
          return;
        }
        if (!getToken()) {
          say("Sign in to write a review");
          return;
        }
        addReviewRequest(itemId, rating, value, name.trim() || undefined, images)
          .then(({ review }) => {
            scrollMode.current = "top";
            commit((current) =>
              atRoute(
                {
                  ...current,
                  session: { ...current.session, reviews: [review, ...current.session.reviews] },
                  toast: { id: Date.now(), message: "Review added" },
                },
                "reviews",
              ),
            );
          })
          .catch((error: Error) => say(error.message || "Could not add the review"));
      },
      setDashTab(tab) {
        scrollMode.current = "top";
        commit((current) =>
          atRoute(current, "dashboard", {
            dashTab: tab,
            formOpen: false,
            editId: 0,
            discussEmail: tab === "discussions" ? current.discussEmail : "",
          }),
        );
      },
      saveReview(id: string, changes: { rating: number; text: string; name: string }) {
        const text = changes.text.trim();
        if (!text) {
          say("A review cannot be empty");
          return;
        }
        const rating = Math.min(5, Math.max(1, Math.round(changes.rating) || 5));
        scrollMode.current = "keep";
        updateReviewRequest(id, { rating, text, name: changes.name.trim() })
          .then((review) => {
            commit((current) => ({
              ...current,
              session: {
                ...current.session,
                reviews: current.session.reviews.map((item) => (item.id === id ? { ...item, ...review, id } : item)),
              },
              toast: { id: Date.now(), message: "Review updated" },
            }));
          })
          .catch((error: Error) => say(error.message || "Could not update the review"));
      },
      deleteReview(id: string) {
        if (!askConfirm(`rev:${id}`)) return;
        scrollMode.current = "keep";
        deleteReviewRequest(id)
          .then(() => {
            commit((current) => ({
              ...current,
              session: {
                ...current.session,
                reviews: current.session.reviews.filter((review) => review.id !== id),
              },
              toast: { id: Date.now(), message: "Review removed" },
            }));
          })
          .catch((error: Error) => say(error.message || "Could not remove the review"));
      },
      openDiscussion(email: string) {
        scrollMode.current = "top";
        commit((current) =>
          atRoute(current, "dashboard", {
            dashTab: "discussions",
            discussEmail: email,
            session: {
              ...current.session,
              threads: withThread(
                current.session.threads,
                email,
                threadMessages(current.session.threads, email),
              ),
            },
          }),
        );
      },
      closeDiscussion() {
        scrollMode.current = "top";
        commit((current) => atRoute(current, "dashboard", { dashTab: "discussions", discussEmail: "" }));
      },
      replyDiscussion(email: string, text: string) {
        const value = text.trim();
        if (!email || !value) return;
        scrollMode.current = "bottom";
        commit((current) =>
          atRoute(
            {
              ...current,
              discussEmail: email,
              session: appendThread(current.session, email, { f: "o", t: value, ts: Date.now() }),
              toast: { id: Date.now(), message: "Reply sent" },
            },
            "dashboard",
            { dashTab: "discussions" },
          ),
        );
      },
      setUserFilter(filter) {
        scrollMode.current = "top";
        commit((current) => atRoute(current, "dashboard", { userFilter: filter }));
      },
      toggleProductForm() {
        scrollMode.current = "top";
        commit((current) =>
          atRoute(current, "dashboard", { formOpen: !current.formOpen, editId: 0 }),
        );
      },
      editProduct(id: number) {
        scrollMode.current = "top";
        commit((current) => atRoute(current, "dashboard", { formOpen: true, editId: id }));
      },
      saveProduct(draft: ProductDraft) {
        const parsed = draftToProduct(draft);
        if ("error" in parsed) {
          say(parsed.error);
          return;
        }
        // Products are saved on the server first; the list only changes once the server confirms.
        const editId = state?.editId ?? 0;
        scrollMode.current = "top";
        const saving = editId ? updateProductRequest(editId, draft) : createProductRequest(draft);
        saving
          .then(({ product }) => {
            commit((current) => {
              const products = editId
                ? current.products.map((item) =>
                    item.id === editId ? { ...product, r: item.r } : item,
                  )
                : [...current.products.filter((item) => item.id !== product.id), product];
              return atRoute(
                {
                  ...current,
                  products,
                  formOpen: false,
                  editId: 0,
                  toast: { id: Date.now(), message: editId ? "Product updated" : "Product added" },
                },
                "dashboard",
              );
            });
          })
          .catch((error: Error) => say(error.message || "Could not save the product"));
      },
      deleteProduct(id: number) {
        if (!askConfirm(`delp:${id}`)) return;
        scrollMode.current = "top";
        deleteProductRequest(id)
          .then(() => {
            commit((current) => {
              const fav = { ...current.fav };
              delete fav[String(id)];
              return atRoute(
                {
                  ...current,
                  fav,
                  products: current.products.filter((product) => product.id !== id),
                  cart: current.cart.filter((item) => item !== id),
                  session: {
                    ...current.session,
                    reviews: current.session.reviews.filter((review) => review.i !== id),
                  },
                  toast: { id: Date.now(), message: "Product removed" },
                },
                "dashboard",
              );
            });
          })
          .catch((error: Error) => say(error.message || "Could not remove the product"));
      },
      toggleUserForm() {
        scrollMode.current = "top";
        commit((current) => atRoute(current, "dashboard", { userFormOpen: !current.userFormOpen }));
      },
      toggleEditUser(email: string) {
        scrollMode.current = "top";
        commit((current) =>
          atRoute(current, "dashboard", { editEmail: current.editEmail === email ? "" : email }),
        );
      },
      async addUser(name: string, email: string, password: string, role: string) {
        const fullName = name.trim();
        const address = email.trim().toLowerCase();
        if (!fullName) return say("Enter a name");
        if (!isEmail(address)) return say("Enter a valid email");
        if (password.length < 6) return say("Password needs 6 characters or more");
        if (state.session.users.some((user) => user.e === address)) return say("This email already exists");
        const hashed = await hashPassword(password);
        scrollMode.current = "top";
        commit((current) =>
          atRoute(
            {
              ...current,
              userFormOpen: false,
              session: {
                ...current.session,
                users: [...current.session.users, { n: fullName, e: address, r: role, h: hashed, o: 0, joined: Date.now() }],
              },
              toast: { id: Date.now(), message: "User added" },
            },
            "dashboard",
          ),
        );
      },
      async saveUser(email: string, role: string, password: string) {
        const user = state.session.users.find((item) => item.e === email);
        if (!user) return;
        if ((user.r || "Client") === "Admin" && role !== "Admin" && adminCount(state.session.users) < 2) {
          say("Keep at least one admin");
          return;
        }
        if (password && password.length < 6) {
          say("Password needs 6 characters or more");
          return;
        }

        let accountId = user._id;
        try {
          if (!accountId) {
            const remote = await fetchUsers();
            accountId = remote.find((item) => item.e === email)?._id;
          }
          if (!accountId) {
            say("This account is not on the server yet. Ask them to sign in once, then change the role.");
            return;
          }
          await updateUserRequest(accountId, { role, ...(password ? { password } : {}) });
        } catch (error) {
          say(error instanceof Error ? error.message : "Could not update this user");
          return;
        }

        const hashed = password ? await hashPassword(password) : user.h;
        scrollMode.current = "top";
        commit((current) =>
          atRoute(
            {
              ...current,
              editEmail: "",
              session: {
                ...current.session,
                users: current.session.users.map((item) =>
                  item.e === email ? { ...item, r: role, h: hashed, _id: accountId } : item,
                ),
              },
              toast: { id: Date.now(), message: "User updated" },
            },
            "dashboard",
          ),
        );
      },
      removeUser(email: string) {
        const user = state.session.users.find((item) => item.e === email);
        if (!user) return;
        if (state.session.me?.e === user.e) {
          say("You cannot remove your own account");
          return;
        }
        if (user.r === "Admin" && adminCount(state.session.users) < 2) {
          say("Keep at least one admin");
          return;
        }
        if (!askConfirm(`user:${email}`)) return;
        scrollMode.current = "top";
        commit((current) =>
          atRoute(
            {
              ...current,
              editEmail: current.editEmail === email ? "" : current.editEmail,
              session: {
                ...current.session,
                users: current.session.users.filter((item) => item.e !== email),
              },
              toast: { id: Date.now(), message: "User removed" },
            },
            "dashboard",
          ),
        );
      },
    };
  }, [state]);

  return <BerryContext.Provider value={api}>{children}</BerryContext.Provider>;
}

export function useBerry() {
  const value = useContext(BerryContext);
  if (!value) throw new Error("Berry Studio is still loading");
  return value;
}

export function useBerryOptional() {
  return useContext(BerryContext);
}
