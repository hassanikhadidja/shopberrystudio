"use client";

import { CATEGORIES, HOLIDAYS, INTERESTS, PCOL } from "@/lib/berry/catalog";
import { money } from "@/lib/berry/model";
import { Icon } from "../Icon";
import { useBerry } from "../store";
import { Empty, ProductGrid, SearchBar, SocialLinks } from "../ui";

export function HomeScreen() {
  const { products, tab, setTab } = useBerry();
  const list = tab === "foryou" ? products : [...products].reverse();

  return (
    <>
      <SearchBar />
      <h1>Inspiration at your fingertips</h1>
      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "foryou"} onClick={() => setTab("foryou")}>
          For you
        </button>
        <button type="button" role="tab" aria-selected={tab === "new"} onClick={() => setTab("new")}>
          New finds
        </button>
      </div>
      {list.length ? (
        <ProductGrid products={list} />
      ) : (
        <p style={{ color: "var(--mut)" }}>No products yet. New printables will show up here.</p>
      )}
      <SocialLinks />
    </>
  );
}

export function BrowseScreen() {
  return (
    <>
      <SearchBar />
      <h2 style={{ fontFamily: "var(--sans)", fontWeight: 700, fontSize: 24, margin: "28px 0 14px" }}>
        Browse by category
      </h2>
      <div className="cats">
        {CATEGORIES.map((category) => (
          <button className="cat" type="button" key={category[1]}>
            <span className="in">
              <span className="th" style={{ background: PCOL[category[2]] }}>
                {category[0] === "gift" ? (
                  <span style={{ fontSize: 34, color: "#fff" }}>
                    <Icon name="gift" />
                  </span>
                ) : (
                  category[0]
                )}
              </span>
              <span>{category[1]}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="sh">
        <h2>Holiday favorites</h2>
        <button className="pillb" type="button">
          See more
        </button>
      </div>
      <div className="hf">
        {HOLIDAYS.map((holiday) => (
          <button type="button" key={holiday[1]}>
            <div className="im" style={{ background: PCOL[holiday[2]] }}>
              {holiday[0]}
            </div>
            {holiday[1]}
          </button>
        ))}
      </div>
      <div className="sh">
        <h2>Browse gift ideas by interest</h2>
        <button className="pillb" type="button">
          See all
        </button>
      </div>
      <div className="gi">
        {INTERESTS.map((interest) => (
          <button type="button" key={interest[1]}>
            <span className="e">{interest[0]}</span>
            <span className="l">{interest[1]}</span>
          </button>
        ))}
      </div>
    </>
  );
}

export function SearchScreen() {
  const { products, query } = useBerry();
  const needle = query.toLowerCase();
  const results = products.filter((product) =>
    `${product.t} ${(product.tags ?? []).join(" ")} ${product.code ?? ""} ${product.d ?? ""}`
      .toLowerCase()
      .includes(needle),
  );

  return (
    <>
      <SearchBar />
      <h2 style={{ margin: "8px 0 14px", fontSize: 20 }}>
        {results.length}
        {results.length === 1 ? " result" : " results"} for “{query}”
      </h2>
      {results.length ? (
        <ProductGrid products={results} />
      ) : (
        <Empty icon="search">
          <p>No items match your search. Try another word.</p>
          <a className="btn alt" href="#home">
            Back to home
          </a>
        </Empty>
      )}
    </>
  );
}

export function FavoritesScreen() {
  const { products, fav } = useBerry();
  const saved = products.filter((product) => fav[String(product.id)]);

  return (
    <>
      <h1 style={{ margin: "24px 0" }}>Favorites</h1>
      {saved.length ? (
        <ProductGrid products={saved} />
      ) : (
        <Empty icon="heart">
          <p>Tap the heart on an item to find it here.</p>
        </Empty>
      )}
      <SocialLinks />
    </>
  );
}

export function CartScreen() {
  const { products, cart, removeFromCart, checkout } = useBerry();
  if (!cart.length) {
    return (
      <div className="empty">
        <span className="big">
          <Icon name="cart" />
        </span>
        <h2 style={{ marginTop: 0 }}>Your cart is empty</h2>
        <p>Looking for ideas?</p>
        <a className="btn alt" href="#home" style={{ marginTop: 16 }}>
          See trending items
        </a>
        <SocialLinks />
      </div>
    );
  }

  const total = cart.reduce((sum, id) => {
    const product = products.find((item) => item.id === id);
    return sum + (product?.p ?? 0);
  }, 0);

  return (
    <>
      <h1 style={{ margin: "24px 0 8px" }}>Cart ({cart.length})</h1>
      {cart.map((id, index) => {
        const product = products.find((item) => item.id === id);
        if (!product) return null;
        return (
          <div className="ci" key={`${id}-${index}`}>
            <div className="img" style={{ background: product.c }}>
              {product.e}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="ttl">{product.t}</div>
              <div className="price">{money(product.p)}</div>
            </div>
            <button className="btn alt" type="button" style={{ padding: "8px 14px" }} onClick={() => removeFromCart(index)}>
              Remove
            </button>
          </div>
        );
      })}
      <div className="sum">
        <span>Total (VAT included)</span>
        <span>{money(total)}</span>
      </div>
      <button className="btn block" type="button" onClick={() => void checkout()}>
        Pay with Paddle
      </button>
      <p style={{ color: "var(--mut)", fontSize: 13, textAlign: "center", marginTop: 10 }}>
        Secure checkout powered by Paddle. Cards and local payment methods supported.
      </p>
      <SocialLinks />
    </>
  );
}
