"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useBerry } from "./store";
import { Icon } from "./Icon";
import { money } from "@/lib/berry/model";
import type { Product } from "@/lib/berry/types";

export function SearchBar() {
  const { route, query, search } = useBerry();
  const [draft, setDraft] = useState("");

  useEffect(() => {
    setDraft(route === "search" ? query : "");
  }, [route, query]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    search(draft);
  }

  return (
    <form className="search" onSubmit={onSubmit}>
      <span>
        <Icon name="search" />
      </span>
      <input
        type="search"
        enterKeyHint="search"
        placeholder="Search for unique items"
        aria-label="Search"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
    </form>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const { fav, toggleFav, openProduct } = useBerry();
  const loved = Boolean(fav[String(product.id)]);

  return (
    <div className="card">
      <div className="img" style={{ background: product.c }}>
        <button
          className="heart"
          type="button"
          aria-pressed={loved}
          aria-label="Add to favorites"
          onClick={() => toggleFav(product.id)}
        >
          <Icon name="heart" />
        </button>
        <a
          href="#product"
          aria-label={product.t}
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 1,
            display: "grid",
            placeItems: "center",
            textDecoration: "none",
          }}
          onClick={(event) => {
            event.preventDefault();
            openProduct(product.id);
          }}
        >
          {product.imgs?.[0] ? (
            <img
              src={product.imgs[0]}
              alt=""
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            product.e
          )}
        </a>
        {product.b ? <span className="bsb">Bestseller</span> : null}
      </div>
      <a
        href="#product"
        className="ttl"
        style={{ display: "block", textDecoration: "none" }}
        onClick={(event) => {
          event.preventDefault();
          openProduct(product.id);
        }}
      >
        {product.t}
      </a>
      <div className="rate">
        <span className="stars">
          <Icon name="star" />
        </span>{" "}
        {product.r}
      </div>
      <div className="price">
        {money(product.p)}
        {product.o ? <span className="old">{money(product.o)}</span> : null}
      </div>
    </div>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export function TopBar({ title, back = true }: { title: string; back?: boolean }) {
  return (
    <div className="topbar">
      {back ? (
        <a className="backb" href="#account" aria-label="Back">
          <span aria-hidden="true">‹</span>
        </a>
      ) : (
        <span />
      )}
      <h1>{title}</h1>
      <span />
    </div>
  );
}

export function Field({
  label,
  name,
  placeholder,
  defaultValue = "",
  multiline = false,
  type = "text",
  autoComplete,
  id,
}: {
  label: string;
  name: string;
  placeholder: string;
  defaultValue?: string;
  multiline?: boolean;
  type?: string;
  autoComplete?: string;
  id?: string;
}) {
  const fieldId = id ?? name;
  return (
    <>
      <label htmlFor={fieldId} style={{ display: "block", margin: "12px 0 4px", fontWeight: 600 }}>
        {label}
      </label>
      {multiline ? (
        <textarea
          id={fieldId}
          name={name}
          className="fld"
          rows={4}
          placeholder={placeholder}
          defaultValue={defaultValue}
        />
      ) : (
        <input
          id={fieldId}
          name={name}
          className="fld"
          type={type}
          placeholder={placeholder}
          defaultValue={defaultValue}
          autoComplete={autoComplete}
        />
      )}
    </>
  );
}

export function PasswordField({
  id,
  label,
  placeholder,
  autoComplete,
  name,
}: {
  id: string;
  label: string;
  placeholder: string;
  autoComplete: string;
  name?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <label htmlFor={id} style={{ display: "block", margin: "12px 0 4px", fontWeight: 600 }}>
        {label}
      </label>
      <div className="pw">
        <input
          id={id}
          name={name ?? id}
          className="fld"
          type={visible ? "text" : "password"}
          placeholder={placeholder}
          autoComplete={autoComplete}
        />
        <button
          className="pwb"
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
    </>
  );
}

export function SwitchRow({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="swr">
      <b>{label}</b>
      <button className="sw" type="button" role="switch" aria-checked={checked} aria-label={label} onClick={onToggle}>
        <i />
      </button>
    </div>
  );
}

export function Empty({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className="empty">
      <span className="big">
        <Icon name={icon} />
      </span>
      {children}
    </div>
  );
}

export function StarPicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <div className="sp" id="sp">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          className={star <= value ? "on" : ""}
          type="button"
          aria-label={`${star} stars`}
          onClick={() => onChange(star)}
        >
          <Icon name="star" />
        </button>
      ))}
    </div>
  );
}

export function Thumbnails({ images }: { images: string[] }) {
  if (!images.length) return null;
  return (
    <div className="thumbs">
      {images.map((src) => (
        <img key={src} src={src} alt="Review photo" />
      ))}
    </div>
  );
}

export function Slides({ children, count }: { children: ReactNode; count: number }) {
  const [index, setIndex] = useState(0);
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const drag = useRef<{ x: number; left: number } | null>(null);

  useEffect(() => {
    if (!node || count < 2) return;
    function onWheel(event: WheelEvent) {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      node?.scrollBy({ left: event.deltaY });
    }
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [node, count]);

  return (
    <>
      <div
        className="slides"
        ref={setNode}
        onScroll={(event) => {
          const scroller = event.currentTarget;
          if (!scroller.clientWidth) return;
          setIndex(Math.round(scroller.scrollLeft / scroller.clientWidth));
        }}
        onPointerDown={(event) => {
          if (count < 2 || event.button !== 0) return;
          drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!drag.current) return;
          event.currentTarget.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        {children}
      </div>
      {count > 1 ? (
        <div className="dots">
          {Array.from({ length: count }, (_, dot) => (
            <button
              key={dot}
              className={dot === index ? "on" : ""}
              type="button"
              aria-label={`Photo ${dot + 1}`}
              onClick={() => node?.scrollTo({ left: dot * node.clientWidth, behavior: "smooth" })}
            />
          ))}
        </div>
      ) : null}
    </>
  );
}

const SOCIALS = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/",
    path: "M12 7a5 5 0 100 10 5 5 0 000-10zm0 8.2A3.2 3.2 0 1115.2 12 3.2 3.2 0 0112 15.2zM17.3 5.5a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4zM7.5 2h9A5.5 5.5 0 0122 7.5v9a5.5 5.5 0 01-5.5 5.5h-9A5.5 5.5 0 012 16.5v-9A5.5 5.5 0 017.5 2zm0 1.8A3.7 3.7 0 003.8 7.5v9a3.7 3.7 0 003.7 3.7h9a3.7 3.7 0 003.7-3.7v-9a3.7 3.7 0 00-3.7-3.7z",
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/",
    path: "M16.6 2h-3.2v13.3a2.7 2.7 0 11-2.7-2.7c.3 0 .5 0 .8.1V9.4a6 6 0 00-.8-.1 5.9 5.9 0 105.9 5.9V8.6a7.4 7.4 0 004.3 1.4V6.8A4.3 4.3 0 0116.6 2z",
  },
  {
    label: "Pinterest",
    href: "https://pin.it/48smvA4C7",
    path: "M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z",
  },
  {
    label: "YouTube",
    href: "https://youtube.com/@easycanvabykoko",
    path: "M21.6 7.2a2.5 2.5 0 00-1.8-1.8C18.3 5 12 5 12 5s-6.3 0-7.8.4A2.5 2.5 0 002.4 7.2C2 8.7 2 12 2 12s0 3.3.4 4.8a2.5 2.5 0 001.8 1.8C5.7 19 12 19 12 19s6.3 0 7.8-.4a2.5 2.5 0 001.8-1.8c.4-1.5.4-4.8.4-4.8s0-3.3-.4-4.8zM10 15V9l5.2 3z",
  },
  {
    label: "Email",
    href: "mailto:khadidja.khaoila.hassani@gmail.com",
    path: "M3 5h18a1 1 0 011 1v12a1 1 0 01-1 1H3a1 1 0 01-1-1V6a1 1 0 011-1zm9 7.2L4.2 6.8 3.2 8l8.8 6.2L20.8 8l-1-1.2z",
  },
] as const;

export function SocialLinks() {
  return (
    <div className="socials">
      {SOCIALS.map((social) => (
        <a
          key={social.label}
          href={social.href}
          target={social.href.startsWith("mailto:") ? undefined : "_blank"}
          rel="noreferrer"
          aria-label={social.label}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={social.path} fill="currentColor" />
          </svg>
        </a>
      ))}
    </div>
  );
}

export function GoogleButton() {
  const { setGoogleOpen } = useBerry();
  return (
    <>
      <div className="or">
        <span>or</span>
      </div>
      <button className="gbtn" type="button" onClick={() => setGoogleOpen(true)}>
        <b>G</b> Continue with Google
      </button>
    </>
  );
}
