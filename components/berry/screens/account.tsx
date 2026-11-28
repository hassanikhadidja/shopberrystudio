"use client";

import { useState, type FormEvent } from "react";
import { ACCOUNT_LINKS } from "@/lib/berry/catalog";
import { readImages } from "@/lib/berry/images";
import { ago, currentRole, findProduct, isEmail, loyaltyPoints, money } from "@/lib/berry/model";
import { Icon, Stars } from "../Icon";
import { useBerry } from "../store";
import { Field, GoogleButton, PasswordField, SocialLinks, StarPicker, Thumbnails, TopBar } from "../ui";

export function AccountScreen() {
  const { session, logout, go } = useBerry();
  const admin = currentRole(session) === "Admin";
  const links = [
    ...ACCOUNT_LINKS.filter(([, target]) => target !== "dashboard" || admin),
    ...(session.me
      ? ([["Log out", "logout"]] as const)
      : ([
          ["Log in", "login"],
          ["Sign up", "signup"],
        ] as const)),
  ];

  return (
    <>
      <div style={{ display: "flex", gap: 16, alignItems: "center", margin: "24px 0" }}>
        <div className="avatar av" style={{ width: 84, height: 84 }} />
        <div>
          <h1 style={{ fontSize: 30 }}>{session.me ? session.me.n : "Guest"}</h1>
          <div style={{ color: "var(--mut)" }}>
            {session.me ? "Welcome to Berry Studio" : "Log in or create an account"}
          </div>
        </div>
      </div>
      <div className="tiles">
        <button className="tile" type="button" onClick={() => go("purchases")}>
          <Icon name="basket" />
          Purchases
        </button>
        <button className="tile" type="button" onClick={() => go("reviews")}>
          <Icon name="star" />
          Reviews
        </button>
        <button className="tile" type="button" onClick={() => go("giftcards")}>
          <Icon name="gift" />
          Gift cards
        </button>
        <button className="tile" type="button" onClick={() => go("downloads")}>
          <Icon name="download" />
          Downloads
        </button>
      </div>
      <ul className="list">
        {links.map(([label, target]) => (
          <li key={target}>
            <button type="button" onClick={() => (target === "logout" ? logout() : go(target))}>
              {label}
              <span>›</span>
            </button>
          </li>
        ))}
      </ul>
      <SocialLinks />
    </>
  );
}

export function LoginScreen({ home = false }: { home?: boolean }) {
  const { login, openForgotPassword } = useBerry();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void login(String(data.get("email") || ""), String(data.get("password") || ""));
  }

  return (
    <>
      <div style={{ marginTop: 24 }}>
        <TopBar title="Log in" back={!home} />
      </div>
      <p style={{ color: "var(--mut)" }}>Welcome back. Log in to see your orders and messages.</p>
      <form onSubmit={onSubmit}>
        <Field label="Email" name="email" placeholder="you@example.com" type="email" autoComplete="email" />
        <PasswordField id="lp" name="password" label="Password" placeholder="Your password" autoComplete="current-password" />
        <div style={{ textAlign: "right", marginTop: 8 }}>
          <button
            type="button"
            onClick={openForgotPassword}
            style={{ background: "none", border: 0, padding: 0, color: "var(--acc)", fontWeight: 600, font: "inherit", cursor: "pointer" }}
          >
            Forgot password?
          </button>
        </div>
        <button className="btn block" type="submit" style={{ marginTop: 20 }}>
          Log in
        </button>
      </form>
      <GoogleButton />
      <p style={{ textAlign: "center", marginTop: 18 }}>
        New here?{" "}
        <a href="#signup" style={{ color: "var(--acc)", fontWeight: 600 }}>
          Create an account
        </a>
      </p>
    </>
  );
}

export function SignupScreen({ home = false }: { home?: boolean }) {
  const { signup } = useBerry();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void signup(
      String(data.get("name") || ""),
      String(data.get("email") || ""),
      String(data.get("password") || ""),
      String(data.get("confirm") || ""),
    );
  }

  return (
    <>
      <div style={{ marginTop: 24 }}>
        <TopBar title="Create your account" back={!home} />
      </div>
      <p style={{ color: "var(--mut)" }}>Join Berry Studio to save your orders, reviews and messages.</p>
      <form onSubmit={onSubmit}>
        <Field label="Full name" name="name" placeholder="Your name" autoComplete="name" />
        <Field label="Email" name="email" placeholder="you@example.com" type="email" autoComplete="email" />
        <PasswordField
          id="spw"
          name="password"
          label="Password (6 characters or more)"
          placeholder="Create a password"
          autoComplete="new-password"
        />
        <PasswordField
          id="sq"
          name="confirm"
          label="Confirm password"
          placeholder="Repeat your password"
          autoComplete="new-password"
        />
        <button className="btn block" type="submit" style={{ marginTop: 20 }}>
          Create account
        </button>
      </form>
      <GoogleButton />
      <p style={{ textAlign: "center", marginTop: 18 }}>
        Already have an account?{" "}
        <a href="#login" style={{ color: "var(--acc)", fontWeight: 600 }}>
          Log in
        </a>
      </p>
    </>
  );
}

export function MessagesScreen() {
  const { session, sendMessage } = useBerry();
  const email = session.me?.e;
  const messages = email ? session.threads[email] ?? session.msgs : session.msgs;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    sendMessage(String(data.get("message") || ""));
    event.currentTarget.reset();
  }

  return (
    <>
      <TopBar title="Messages" />
      <div className="owner">
        <span className="avatar av" style={{ width: 48, height: 48 }} />
        <div>
          <b>Berry Studio owner</b>
          <div style={{ color: "var(--mut)", fontSize: 14 }}>Usually replies in about 2 hours</div>
        </div>
      </div>
      <div className="chat">
        {messages.map((message, index) => {
          const bubble = (
            <div className={`b ${message.f}`} key={`${message.ts}-${index}`}>
              {message.t}
              <small>{ago(message.ts)}</small>
            </div>
          );
          return message.f === "o" ? (
            <div className="mr" key={`${message.ts}-${index}`}>
              <span className="avatar av" />
              {bubble}
            </div>
          ) : (
            bubble
          );
        })}
      </div>
      <p style={{ color: "var(--mut)", fontSize: 13 }}>This conversation refreshes every 3 days.</p>
      <form className="row" onSubmit={onSubmit}>
        <input className="fld" name="message" placeholder="Write a message" aria-label="Message" />
        <button className="btn" type="submit" style={{ flex: "none" }}>
          Send
        </button>
      </form>
    </>
  );
}

export function NotificationsScreen() {
  const { session, toggleNotifications } = useBerry();
  return (
    <>
      <TopBar title="Notifications and deals" />
      <div className="rv" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <b>Email notifications</b>
          <div style={{ color: "var(--mut)", fontSize: 14 }}>Deals, new printables and order updates</div>
        </div>
        <button
          className="sw"
          type="button"
          role="switch"
          aria-checked={session.notif}
          aria-label="Email notifications"
          onClick={toggleNotifications}
        >
          <i />
        </button>
      </div>
      <p style={{ color: "var(--mut)" }}>
        {session.notif ? "You will keep receiving emails." : "Emails are turned off."}
      </p>
    </>
  );
}

function ForgotPasswordForm() {
  const { submitForgotPassword, say } = useBerry();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") || "").trim();
    if (!isEmail(email)) {
      say("Enter the email address on your account");
      return;
    }
    submitForgotPassword(email);
    form.reset();
  }

  return (
    <>
      <TopBar title="Help and support" />
      <h2 style={{ marginTop: 8 }}>Forgot password</h2>
      <p>Enter the email address on your account and we will help you reset your password.</p>
      <form onSubmit={onSubmit}>
        <Field label="Email" name="email" placeholder="you@example.com" type="email" autoComplete="email" />
        <button className="btn block" type="submit" style={{ marginTop: 16 }}>
          Send request
        </button>
      </form>
      <p style={{ textAlign: "center", marginTop: 18 }}>
        Remembered it?{" "}
        <a href="#login" style={{ color: "var(--acc)", fontWeight: 600 }}>
          Log in
        </a>
      </p>
    </>
  );
}

export function SupportScreen() {
  const { mailSupport, supportTopic } = useBerry();

  if (supportTopic === "forgot") return <ForgotPasswordForm />;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const message = String(data.get("message") || "").trim();
    if (!message) return;
    mailSupport(String(data.get("subject") || ""), message);
    form.reset();
  }

  return (
    <>
      <TopBar title="Help and support" />
      <p>Send us a message and we will get back to you.</p>
      <form onSubmit={onSubmit}>
        <Field label="Subject" name="subject" placeholder="How can we help?" />
        <Field label="Message" name="message" placeholder="Describe your question" multiline />
        <button className="btn block" type="submit" style={{ marginTop: 16 }}>
          Send
        </button>
      </form>
      <p style={{ marginTop: 22, fontSize: 14, color: "var(--mut)" }}>
        <a href="#terms" style={{ color: "var(--acc)", fontWeight: 600 }}>
          Terms of Use
        </a>
        {" · "}
        <a href="#privacy" style={{ color: "var(--acc)", fontWeight: 600 }}>
          Privacy Policy
        </a>
      </p>
    </>
  );
}

export function ReviewsScreen() {
  const { session, products, addReview } = useBerry();
  const [rating, setRating] = useState(5);
  const [images, setImages] = useState<string[]>([]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    addReview(
      Number(data.get("item")),
      rating,
      String(data.get("text") || ""),
      String(data.get("name") || ""),
      images,
    );
  }

  return (
    <>
      <TopBar title="Reviews" />
      <h2 style={{ marginTop: 0 }}>Your reviews</h2>
      {session.reviews.map((review, index) => (
        <div className="rv" key={`${review.d}-${index}`}>
          <div className="stars">
            <Stars count={review.s} />
          </div>
          <p>{review.t}</p>
          {review.im?.length ? (
            <div className="thumbs">
              {review.im.map((src) => (
                <img key={src} src={src} alt="Review photo" />
              ))}
            </div>
          ) : null}
          <p style={{ margin: "8px 0 0" }}>
            <b>{review.n || "You"}</b> · {findProduct(products, review.i).t} ·{" "}
            <span style={{ color: "var(--mut)" }}>{review.d}</span>
          </p>
        </div>
      ))}
      <h2>Add a review</h2>
      <form onSubmit={onSubmit}>
        <Field label="Your name" name="name" placeholder="Name" />
        <label htmlFor="ri" style={{ display: "block", margin: "12px 0 4px", fontWeight: 600 }}>
          Item
        </label>
        <select id="ri" name="item" className="fld" defaultValue={String(session.purchases[0]?.i ?? "")}>
          {session.purchases.map((order) => (
            <option key={`${order.i}-${order.ts}`} value={order.i}>
              {findProduct(products, order.i).t}
            </option>
          ))}
        </select>
        <label style={{ display: "block", margin: "12px 0 4px", fontWeight: 600 }}>Rating</label>
        <StarPicker value={rating} onChange={setRating} />
        <Field label="Your review" name="text" placeholder="Share your experience" multiline />
        <label htmlFor="pcr" style={{ display: "block", margin: "12px 0 4px", fontWeight: 600 }}>
          Pictures (up to 3)
        </label>
        <input
          id="pcr"
          className="fld"
          type="file"
          accept="image/*"
          multiple
          onChange={(event) => {
            const files = event.target.files;
            if (!files) return;
            void readImages(files, 3).then(setImages);
          }}
        />
        <Thumbnails images={images} />
        <button className="btn block" type="submit" style={{ marginTop: 16 }}>
          Submit review
        </button>
      </form>
    </>
  );
}

export function DownloadsScreen() {
  const { download, mailDownload, session, products } = useBerry();
  const owned = [...new Set(session.purchases.map((order) => order.i))]
    .map((id) => products.find((product) => product.id === id))
    .filter((product) => product != null);

  return (
    <>
      <TopBar title="Downloads" />
      {owned.length ? (
        owned.map((product) => (
          <div className="rv" key={product.id}>
            <b>{product.t}</b>
            <div style={{ color: "var(--mut)", fontSize: 14, marginBottom: 10 }}>
              <Icon name="download" /> {product.files?.length ? `${product.files.length} file${product.files.length === 1 ? "" : "s"}` : "Digital download"}
            </div>
            <div className="row">
              <button className="btn alt" type="button" onClick={download}>
                Download
              </button>
              <button className="btn alt" type="button" onClick={() => mailDownload(product.t)}>
                Send by email
              </button>
            </div>
          </div>
        ))
      ) : (
        <p style={{ color: "var(--mut)" }}>No downloads yet. Files from your purchases show up here.</p>
      )}
    </>
  );
}

export function PurchasesScreen() {
  const { session, products } = useBerry();
  const orders = [...session.purchases].reverse();
  return (
    <>
      <TopBar title="Purchases" />
      {orders.length ? (
        orders.map((order, index) => {
          const product = findProduct(products, order.i);
          return (
            <div className="ci" key={`${order.ts}-${index}`}>
              <div className="img" style={{ background: product.c }}>
                {product.e}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="ttl">{product.t}</div>
                <div style={{ color: "var(--mut)", fontSize: 14 }}>
                  {ago(order.ts)} · Delivered
                </div>
              </div>
              <div className="price">{money(product.p)}</div>
            </div>
          );
        })
      ) : (
        <p>No purchases yet.</p>
      )}
    </>
  );
}

export function GiftCardsScreen() {
  const { session, products } = useBerry();
  const points = loyaltyPoints(products, session.purchases);
  const next = Math.ceil((points + 1) / 500) * 500;

  return (
    <>
      <TopBar title="Gift cards" />
      <div className="lc">
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <b style={{ font: "600 22px var(--serif)" }}>Berry Studio</b>
          <span>Loyalty card</span>
        </div>
        <div className="pts">
          {points}
          <small> points</small>
        </div>
        <div className="bar" style={{ background: "#fff5" }}>
          <i style={{ width: `${(points % 500) / 5}%`, background: "#fff" }} />
        </div>
        <p style={{ margin: "8px 0 0", fontSize: 14 }}>{next - points} points to your next reward</p>
        <div className="code">KHADIDJA · 0042 7781</div>
      </div>
      <p style={{ color: "var(--mut)" }}>
        Earn 10 points for every $1 spent. Every 500 points unlocks a $5 reward.
      </p>
    </>
  );
}
