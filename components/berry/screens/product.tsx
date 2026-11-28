"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { POLICY_BLOCKS, type DetailBlock } from "@/lib/berry/catalog";
import { findProduct, money } from "@/lib/berry/model";
import type { Product, Review } from "@/lib/berry/types";
import { Icon, Stars } from "../Icon";
import { useBerry } from "../store";
import { ProductGrid, Slides } from "../ui";

export function ProductScreen() {
  const berry = useBerry();
  const product = findProduct(berry.products, berry.productId);
  return <ProductDetail product={product} />;
}

function ProductDetail({ product }: { product: Product }) {
  const { products, fav, toggleFav, addToCart, share, showMore, more, back, session, say, notify } = useBerry();
  const [shareOpen, setShareOpen] = useState(false);
  const [descOpen, setDescOpen] = useState(false);
  const shareBox = useRef<HTMLDivElement>(null);
  const loved = Boolean(fav[String(product.id)]);
  const others = products.filter((item) => item.id !== product.id);
  const reviews = session.reviews.filter((review) => review.i === product.id);
  const shownReviews = reviews.slice(0, more.rev ? reviews.length : 1);
  const score = reviews.length
    ? (reviews.reduce((sum, review) => sum + review.s, 0) / reviews.length).toFixed(1)
    : "–";
  const coloring = product.id === 3;
  const description =
    product.d ||
    (coloring
      ? "500+ coloring pages: castles, astronauts, dinosaurs, animals."
      : "A printable from Berry Studio. Instant download after payment.");
  const blocks: DetailBlock[] = [
    { title: "Description", text: description },
    ...(product.included?.length ? [{ title: "What's included", items: product.included }] : []),
    ...(product.perfect?.length ? [{ title: "Perfect for", items: product.perfect }] : []),
    ...(product.benefits?.length ? [{ title: "Benefits", items: product.benefits }] : []),
  ];

  useEffect(() => {
    if (!shareOpen) return;
    function onPointer(event: MouseEvent) {
      if (!shareBox.current?.contains(event.target as Node)) setShareOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setShareOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [shareOpen]);

  async function copyLink() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      notify("Link copied");
    } catch {
      say("Could not copy");
    }
    setShareOpen(false);
  }

  return (
    <>
      <div className="pd" style={{ marginTop: 16, gap: 8 }}>
        <div className="share-wrap" ref={shareBox}>
        <div className="cover" style={coloring ? undefined : { background: product.c }}>
          <button className="ov" style={{ left: 12 }} type="button" aria-label="Back" onClick={back}>
            ‹
          </button>
          <button
            className="ov"
            style={{ right: 64 }}
            type="button"
            aria-pressed={loved}
            aria-label="Add to favorites"
            onClick={() => toggleFav(product.id)}
          >
            <Icon name="heart" />
          </button>
          <button
            className="ov"
            style={{ right: 12 }}
            type="button"
            aria-label="Share"
            aria-expanded={shareOpen}
            onClick={() => setShareOpen((open) => !open)}
          >
            <ShareIcon />
          </button>
          {coloring ? <ColoringSlides /> : <PhotoSlides product={product} />}
        </div>
        {shareOpen ? (
          <div className="share-pop" role="menu">
            <button type="button" role="menuitem" onClick={() => void copyLink()}>
              Copy link
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const url = window.location.href;
                window.location.href = `mailto:?subject=${encodeURIComponent(product.t)}&body=${encodeURIComponent(url)}`;
                setShareOpen(false);
              }}
            >
              Email
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setShareOpen(false);
                void share();
              }}
            >
              Share
            </button>
          </div>
        ) : null}
        </div>
        <div className="buy">
          <div className="pills" style={{ marginTop: 0 }}>
            <span className="pill g">{product.o ? (coloring ? "Sale ends December 1" : "On sale") : "Instant download"}</span>
            <span className="pill">{product.b || coloring ? "Bestseller" : "Digital"}</span>
          </div>
          <div className="bigp">
            {money(product.p)}{" "}
            {product.o ? (
              <span className="old" style={{ fontSize: 18 }}>
                {money(product.o)}
              </span>
            ) : null}
          </div>
          <h1 style={{ fontSize: 26 }}>{coloring ? "500+ Coloring Pages Pack – Instant Download" : product.t}</h1>
          <div className="facts">
            <div>
              Delivery<b>Free</b>
            </div>
            <div>
              Ratings
              <b>
                <span className="stars">
                  <Icon name="star" />
                </span>{" "}
                {score}
              </b>
            </div>
            <div>
              Format
              <b>
                <Icon name="download" /> Digital
              </b>
            </div>
          </div>
          <div className="row">
            <button className="btn alt" type="button" onClick={() => addToCart(product.id)}>
              Add to cart
            </button>
            <button className="btn" type="button" onClick={() => addToCart(product.id, true)}>
              Buy now
            </button>
          </div>
          <p style={{ fontSize: 13, color: "var(--mut)", margin: "22px 0 0" }}>
            By making a purchase, you agree to our{" "}
            <a href="#terms" style={{ color: "var(--acc)", fontWeight: 600 }}>
              Terms of Use
            </a>{" "}
            and{" "}
            <a href="#privacy" style={{ color: "var(--acc)", fontWeight: 600 }}>
              Privacy Policy
            </a>
            .
          </p>
        </div>
      </div>
      <section style={{ marginTop: 16 }}>
        <h2 style={{ marginTop: 16 }}>Item reviews</h2>
        <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ font: "600 56px/1 var(--serif)" }}>
            {score}{" "}
            <span className="stars" style={{ fontSize: 36 }}>
              <Icon name="star" />
            </span>
          </div>
        </div>
        {shownReviews.map((review) => (
          <div className="rv" key={review.id ?? `${review.n}-${review.d}`}>
            <div className="stars">
              <Stars count={review.s} />
            </div>
            <p>{review.t}</p>
            <b>{review.n || "Customer"}</b> · <span style={{ color: "var(--mut)" }}>{review.d}</span>
          </div>
        ))}
        <p style={{ color: "var(--mut)", fontSize: 14 }}>All reviews come from verified buyers.</p>
        {reviews.length > 1 && !more.rev ? (
          <button className="btn block" type="button" style={{ marginTop: 16 }} onClick={() => showMore("rev")}>
            Show all reviews ({reviews.length})
          </button>
        ) : null}
      </section>
      <section>
        <h2>Item details</h2>
        <p style={{ marginBottom: 12, color: "var(--acc)" }}>
          <Icon name="download" /> Digital download
          {product.pdf ? ` · ${product.pdf} PDF${product.pdf > 1 ? "s" : ""} included` : ""}
        </p>
        <p
          style={{
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {description}
        </p>
        <button className="btn block" type="button" style={{ marginTop: 16 }} onClick={() => setDescOpen(true)}>
          See full description
        </button>
        {descOpen ? (
          <DescriptionDrawer blocks={blocks} onClose={() => setDescOpen(false)} />
        ) : null}
        {product.files?.length ? (
          <div>
            {product.files.map((file) => (
              <a
                className="doc"
                key={file.id}
                href={file.href}
                download={file.source === "device" ? file.name : undefined}
                target={file.source === "github" ? "_blank" : undefined}
                rel={file.source === "github" ? "noreferrer" : undefined}
              >
                <span className="kind">{file.kind}</span>
                <span className="ttl">{file.name}</span>
              </a>
            ))}
          </div>
        ) : null}
        <details style={{ marginTop: 24 }}>
          <summary>Delivery and terms of sale</summary>
          <p>Your files are ready to download as soon as your payment is confirmed.</p>
        </details>
        <details>
          <summary>Purchase protection</summary>
          <p>We protect you if something goes wrong with an eligible order.</p>
        </details>
      </section>
      <h2 style={{ marginTop: 16 }}>More items</h2>
      <ProductGrid products={others.slice(0, more.items ? 7 : 4)} />
      {more.items || others.length <= 4 ? null : (
        <p style={{ textAlign: "center", marginTop: 20 }}>
          <button className="btn alt" type="button" onClick={() => showMore("items")}>
            See more items
          </button>
        </p>
      )}
    </>
  );
}

function DescriptionDrawer({ blocks, onClose }: { blocks: DetailBlock[]; onClose: () => void }) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const sections = [...blocks, ...POLICY_BLOCKS];
  const policyStart = blocks.length;

  return createPortal(
    <div className="drawer-scrim" onClick={onClose}>
      <div className="drawer" role="dialog" aria-modal="true" aria-label="Full description" onClick={(event) => event.stopPropagation()}>
        <div className="grab" />
        <div className="drawer-head">
          <h2>Full description</h2>
          <button className="btn alt" type="button" style={{ padding: "8px 16px" }} onClick={onClose}>
            Close
          </button>
        </div>
        {sections.map((block, index) => (
          <section key={block.title} className={`drawer-block${index === policyStart ? " policy" : ""}`}>
            <h3>{block.title}</h3>
            {block.text ? <p>{block.text}</p> : null}
            {block.items ? (
              <ul>
                {block.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </div>
    </div>,
    document.body,
  );
}

function ShareIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="18" cy="5" r="3" stroke="currentColor" strokeWidth="2" />
      <circle cx="6" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
      <circle cx="18" cy="19" r="3" stroke="currentColor" strokeWidth="2" />
      <path d="M8.6 10.8 15.4 6.9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M8.6 13.2 15.4 17.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function ColoringSlides() {
  return (
    <Slides count={4}>
      <div className="slide">
        <div className="sheets">
          <span>🏰</span>
          <span>🧑‍🚀</span>
          <span>🦖</span>
          <span>🎈</span>
        </div>
        <div className="board">
          <div className="yel">500+</div>
          <div className="kids">
            <i style={{ color: "#ff4f7b" }}>K</i>
            <i style={{ color: "#ff9f1c" }}>I</i>
            <i style={{ color: "#2ec4b6" }}>D</i>
            <i style={{ color: "#4cc552" }}>S</i>
          </div>
          <div className="col">COLORING</div>
          <div className="pg">PAGES</div>
        </div>
        <div className="chars">
          <span>👦</span>
          <span>🐱🐶</span>
          <span>👧</span>
        </div>
        <div className="badge2">Instant download</div>
      </div>
      <div className="slide s2">
        <div className="g6">
          <span>🐘</span>
          <span>🦁</span>
          <span>🚀</span>
          <span>🧜‍♀️</span>
          <span>🦄</span>
          <span>🐠</span>
        </div>
        <p className="cap">Castles, space, dinosaurs and more</p>
      </div>
      <div className="slide s3">
        <h2>What’s included</h2>
        <ul>
          <li>📥 2 PDF files</li>
          <li>🎨 500+ unique pages</li>
          <li>🖨️ A4 and Letter sizes</li>
          <li>✅ Personal use</li>
        </ul>
      </div>
      <div className="slide s4">
        <div className="big4">🖨️ 🖍️ 🎨</div>
        <h2>Print. Color. Repeat.</h2>
      </div>
    </Slides>
  );
}

function PhotoSlides({ product }: { product: Product }) {
  const images = product.imgs ?? [];
  return (
    <Slides count={Math.max(images.length, 1)}>
      {images.length ? (
        images.map((src) => (
          <div className="slide" key={src}>
            <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        ))
      ) : (
        <div className="slide" style={{ display: "grid", placeItems: "center", fontSize: "clamp(90px,28vw,170px)" }}>
          {product.e}
        </div>
      )}
    </Slides>
  );
}
