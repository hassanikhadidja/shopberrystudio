"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { NAV, SUB_ROUTES } from "@/lib/berry/catalog";
import { googleConfigured, preloadGoogleScript, renderGoogleButton } from "@/lib/berry/google";
import { Icon } from "./Icon";
import {
  AccountScreen,
  DownloadsScreen,
  GiftCardsScreen,
  LoginScreen,
  MessagesScreen,
  NotificationsScreen,
  PurchasesScreen,
  ReviewsScreen,
  SignupScreen,
  SupportScreen,
} from "./screens/account";
import { DashboardScreen } from "./screens/dashboard";
import { BrowseScreen, CartScreen, FavoritesScreen, HomeScreen, SearchScreen } from "./screens/market";
import { PrivacyScreen, TermsScreen } from "./screens/legal";
import { ProductScreen } from "./screens/product";
import { BerryProvider, useBerryOptional } from "./store";
import { Field } from "./ui";

function currentTab(id: string, route: string) {
  return (
    id === route ||
    (route === "product" && id === "home") ||
    ((route === "terms" || route === "privacy") && id === "home") ||
    (route === "search" && id === "browse") ||
    (id === "account" && SUB_ROUTES.includes(route))
  );
}

function Screen() {
  const { route, session } = useBerryOptional()!;
  switch (route) {
    case "browse":
      return <BrowseScreen />;
    case "search":
      return <SearchScreen />;
    case "fav":
      return <FavoritesScreen />;
    case "cart":
      return <CartScreen />;
    case "account":
      // Guests land on Log in; the account page is for signed-in users only.
      return session.me ? <AccountScreen /> : <LoginScreen home />;
    case "product":
      return <ProductScreen />;
    case "login":
      return <LoginScreen />;
    case "signup":
      return <SignupScreen />;
    case "messages":
      return <MessagesScreen />;
    case "notifications":
      return <NotificationsScreen />;
    case "support":
      return <SupportScreen />;
    case "reviews":
      return <ReviewsScreen />;
    case "downloads":
      return <DownloadsScreen />;
    case "purchases":
      return <PurchasesScreen />;
    case "giftcards":
      return <GiftCardsScreen />;
    case "dashboard":
      return <DashboardScreen />;
    case "terms":
      return <TermsScreen />;
    case "privacy":
      return <PrivacyScreen />;
    default:
      return <HomeScreen />;
  }
}

function GoogleModal() {
  const berry = useBerryOptional();
  const open = Boolean(berry?.googleOpen);
  const real = googleConfigured();
  const buttonRef = useRef<HTMLDivElement>(null);
  const signIn = useRef(berry?.signInWithGoogle);
  const [loadError, setLoadError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    signIn.current = berry?.signInWithGoogle;
  });

  // Download Google's script as soon as the app opens, not when the modal opens.
  useEffect(() => {
    if (real) preloadGoogleScript();
  }, [real]);

  useEffect(() => {
    if (!open) return;
    if (!real) {
      document.getElementById("ge")?.focus();
      return;
    }
    const container = buttonRef.current;
    if (!container) return;
    let cancelled = false;
    setLoadError("");
    setReady(false);
    renderGoogleButton(
      container,
      (credential) => void signIn.current?.(credential),
      Math.min(320, Math.max(220, container.clientWidth || 280)),
    )
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : "Google sign-in failed to load");
      });
    return () => {
      cancelled = true;
    };
  }, [open, real]);

  if (!berry?.googleOpen) return null;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    berry?.continueGoogle(String(data.get("email") || ""));
  }

  return (
    <div className="modal" id="gm" role="dialog" aria-modal="true" aria-labelledby="google-title">
      <div>
        <h2 id="google-title" style={{ margin: "0 0 6px", fontSize: 22 }}>
          Continue with Google
        </h2>
        {real ? (
          <>
            <p style={{ color: "var(--mut)", fontSize: 14, margin: "0 0 14px" }}>
              Choose your Google account to sign in or create your Berry Studio account.
            </p>
            <div ref={buttonRef} style={{ display: "flex", justifyContent: "center", minHeight: 44 }} />
            {!ready && !loadError ? (
              <p role="status" style={{ color: "var(--mut)", fontSize: 14, margin: "8px 0 0", textAlign: "center" }}>
                Loading Google sign-in…
              </p>
            ) : null}
            {loadError ? (
              <p role="alert" style={{ color: "var(--mut)", fontSize: 14, margin: "12px 0 0" }}>
                {loadError}
              </p>
            ) : null}
            <div className="row" style={{ marginTop: 18 }}>
              <button className="btn alt" type="button" onClick={() => berry.setGoogleOpen(false)}>
                Cancel
              </button>
            </div>
          </>
        ) : (
          <>
            <p style={{ color: "var(--mut)", fontSize: 14, margin: "0 0 8px" }}>
              Demo only: add NEXT_PUBLIC_GOOGLE_CLIENT_ID to enable real Google sign-in.
            </p>
            <form onSubmit={onSubmit}>
              <Field id="ge" label="Google email" name="email" placeholder="you@gmail.com" type="email" autoComplete="email" />
              <div className="row" style={{ marginTop: 18 }}>
                <button className="btn alt" type="button" onClick={() => berry.setGoogleOpen(false)}>
                  Cancel
                </button>
                <button className="btn" type="submit">
                  Continue
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

function Shell() {
  const berry = useBerryOptional();
  if (!berry) return <div className="wrap" id="app" />;

  return (
    <>
      <div className="wrap" id="app">
        <Screen />
      </div>
      <nav className="bar2" aria-label="Main navigation">
        {NAV.map(([id, icon, label]) => {
          const current = currentTab(id, berry.route);
          return (
            <button key={id} type="button" aria-current={current ? "page" : undefined} onClick={() => berry.go(id)}>
              <Icon name={icon} />
              {label}
              {id === "cart" && berry.cart.length ? <i className="badge">{berry.cart.length}</i> : null}
            </button>
          );
        })}
      </nav>
      {berry.toast && (berry.toast.error || berry.toast.notice) ? (
        <div className="toast" role="status">
          {berry.toast.message}
          {berry.toast.go ? (
            <a
              href={`#${berry.toast.go}`}
              style={{ marginLeft: 12, fontWeight: 600, color: "inherit", textDecoration: "underline" }}
            >
              View
            </a>
          ) : null}
        </div>
      ) : null}
      <GoogleModal />
    </>
  );
}

export function BerryApp() {
  return (
    <BerryProvider>
      <Shell />
    </BerryProvider>
  );
}
