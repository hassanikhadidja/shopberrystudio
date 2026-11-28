"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { DOCUMENT_ACCEPT, githubDocument, readDocument } from "@/lib/berry/documents";
import { readImages } from "@/lib/berry/images";
import { ago, currentRole, findProduct, money, sold, threadMessages } from "@/lib/berry/model";
import { monthSales, weekSales } from "@/lib/berry/sales";
import { Stars } from "../Icon";
import { useBerry } from "../store";
import { Field, PasswordField, StarPicker, SwitchRow, TopBar } from "../ui";
import type { Message, Product, ProductFile, Review } from "@/lib/berry/types";

export function DashboardScreen() {
  const { dashTab, setDashTab, session } = useBerry();
  const tabs = ["overview", "products", "users", "discussions", "reviews", "help"] as const;

  if (currentRole(session) !== "Admin") {
    return (
      <>
        <TopBar title="Dashboard" />
        <div className="empty">
          <h2 style={{ marginTop: 0 }}>Admins only</h2>
          <p>{session.me ? "Your account does not have access to the dashboard." : "Log in with an admin account to open the dashboard."}</p>
          <a className="btn alt" href={session.me ? "#account" : "#login"} style={{ marginTop: 16 }}>
            {session.me ? "Back to your account" : "Log in"}
          </a>
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar title="Dashboard" />
      <div className="seg" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={dashTab === tab}
            onClick={() => setDashTab(tab)}
          >
            {tab[0].toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>
      {dashTab === "overview" ? <Overview /> : null}
      {dashTab === "products" ? <ProductsPanel /> : null}
      {dashTab === "users" ? <UsersPanel /> : null}
      {dashTab === "discussions" ? <DiscussionsPanel /> : null}
      {dashTab === "reviews" ? <ReviewsPanel /> : null}
      {dashTab === "help" ? <HelpPanel /> : null}
    </>
  );
}

function Overview() {
  const { products, session } = useBerry();
  const [focus, setFocus] = useState<"purchases" | "products" | "users">("purchases");
  const [open, setOpen] = useState<null | "purchases" | "products" | "users">("purchases");
  const ranked = [...products].sort((a, b) => sold(b, session.purchases) - sold(a, session.purchases));
  const moneyReceived = products.reduce((sum, product) => sum + product.p * sold(product, session.purchases), 0);
  const purchases = products.reduce((sum, product) => sum + sold(product, session.purchases), 0);
  const admins = session.users.filter((user) => user.r === "Admin").length;
  const clients = session.users.filter((user) => user.r !== "Admin").length;
  const top = sold(ranked[0] ?? { id: 0, p: 0, o: 0, t: "", r: "", e: "", c: "" }, session.purchases) || 1;
  const purchased = ranked.filter((product) => sold(product, session.purchases) > 0);

  function choose(panel: "purchases" | "products" | "users") {
    setFocus(panel);
    setOpen((current) => (current === panel ? null : panel));
  }

  const stamps =
    focus === "purchases"
      ? session.purchases
      : focus === "products"
        ? products.flatMap((product) => (product.added ? [{ ts: product.added }] : []))
        : session.users.map((user) => ({ ts: user.joined && user.joined > 0 ? user.joined : Date.now() }));

  return (
    <>
      <div className="sg">
        <div className="stat">
          <small>Money received</small>
          <b>{money(moneyReceived)}</b>
          <em>from completed orders</em>
        </div>
        <button className="stat" type="button" aria-expanded={open === "purchases"} onClick={() => choose("purchases")}>
          <small>Total purchases</small>
          <b>{purchases}</b>
          <em>completed orders</em>
        </button>
        <button className="stat" type="button" aria-expanded={open === "products"} onClick={() => choose("products")}>
          <small>Products</small>
          <b>{products.length}</b>
          <em>in your shop</em>
        </button>
        <button className="stat" type="button" aria-expanded={open === "users"} onClick={() => choose("users")}>
          <small>Users</small>
          <b>{session.users.length}</b>
          <em>
            {admins} admin, {clients} clients
          </em>
        </button>
      </div>
      <SalesChart mode={focus} stamps={stamps} />
      {open === "purchases" ? (
        <section>
          <h2 style={{ marginTop: 8 }}>Products purchased</h2>
          {purchased.length ? (
            purchased.map((product) => (
              <ProductStatRow key={product.id} product={product} units={sold(product, session.purchases)} />
            ))
          ) : (
            <p style={{ color: "var(--mut)" }}>No products have been purchased yet.</p>
          )}
        </section>
      ) : null}
      {open === "products" ? (
        <section>
          <h2 style={{ marginTop: 8 }}>Products added</h2>
          {products.length ? (
            products.map((product) => <ProductStatRow key={product.id} product={product} units={sold(product, session.purchases)} />)
          ) : (
            <p style={{ color: "var(--mut)" }}>No products have been added yet.</p>
          )}
        </section>
      ) : null}
      {open === "users" ? (
        <section>
          <h2 style={{ marginTop: 8 }}>Users joined</h2>
          {session.users.length ? (
            [...session.users]
              .sort((a, b) => (b.joined ?? 0) - (a.joined ?? 0))
              .map((user) => (
                <div className="ci" key={user.e}>
                  <span className="avatar" style={{ width: 44, height: 44, fontSize: 18 }}>
                    {(user.n[0] || "?").toUpperCase()}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b>{user.n}</b>
                    <div style={{ color: "var(--mut)", fontSize: 14 }}>
                      {user.e} · {user.joined ? ago(user.joined) : "Joined"}
                    </div>
                  </div>
                  <span className={`pill${user.r === "Admin" ? " g" : ""}`}>{user.r || "Client"}</span>
                </div>
              ))
          ) : (
            <p style={{ color: "var(--mut)" }}>No users have joined yet.</p>
          )}
        </section>
      ) : null}
      <h2>Top 5 best sellers</h2>
      {ranked.length ? (
        ranked.slice(0, 5).map((product, index) => (
          <div className="ci" key={product.id}>
            <b style={{ font: "600 26px var(--serif)", width: 24 }}>{index + 1}</b>
            <Thumb product={product} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="ttl">{product.t}</div>
              <div className="mini">
                <i style={{ width: `${Math.round((sold(product, session.purchases) / top) * 100)}%` }} />
              </div>
              <div style={{ color: "var(--mut)", fontSize: 14 }}>
                {sold(product, session.purchases)} sold · {money(product.p * sold(product, session.purchases))}
              </div>
            </div>
          </div>
        ))
      ) : (
        <p style={{ color: "var(--mut)" }}>No products yet.</p>
      )}
    </>
  );
}

function ProductStatRow({ product, units }: { product: Product; units: number }) {
  return (
    <div className="ci">
      <Thumb product={product} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="ttl">{product.t}</div>
        <div style={{ color: "var(--mut)", fontSize: 14 }}>
          {units} purchased · {money(product.p)}
        </div>
      </div>
    </div>
  );
}

function SalesChart({ mode, stamps }: { mode: "purchases" | "products" | "users"; stamps: { ts: number }[] }) {
  const [range, setRange] = useState<"week" | "month">("week");
  useEffect(() => {
    setRange("week");
  }, [mode]);
  const points = range === "week" ? weekSales(stamps) : monthSales(stamps);
  const peak = Math.max(...points.map((point) => point.count), 4);
  const total = points.reduce((sum, point) => sum + point.count, 0);
  const copy = {
    purchases: { week: "Sales this week", year: "Sales this year", one: "order", many: "orders" },
    products: { week: "Products added this week", year: "Products added this year", one: "product", many: "products" },
    users: { week: "Users joined this week", year: "Users joined this year", one: "user", many: "users" },
  }[mode];

  return (
    <div className="sales">
      <div className="sales-head">
        <div>
          <b>{range === "week" ? copy.week : copy.year}</b>
          <small>
            {total} {total === 1 ? copy.one : copy.many}
          </small>
        </div>
        <div className="chips" role="tablist" aria-label="Sales period">
          <button type="button" className="chip" aria-pressed={range === "week"} onClick={() => setRange("week")}>
            Week
          </button>
          <button type="button" className="chip" aria-pressed={range === "month"} onClick={() => setRange("month")}>
            Month
          </button>
        </div>
      </div>
      <div className={`sales-plot${range === "month" ? " year" : ""}`}>
        {points.map((point) => (
          <div className="sale-col" key={point.title} title={`${point.title}: ${point.count}`}>
            <em>{point.count}</em>
            <i style={{ height: `${point.count === 0 ? 0 : Math.max(14, Math.round((point.count / peak) * 120))}px` }} />
            <span>{point.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Thumb({ product }: { product: Product }) {
  const image = product.imgs?.[0];
  return (
    <div className="img" style={{ background: product.c }}>
      {image ? <img src={image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : product.e}
    </div>
  );
}

function ProductsPanel() {
  const { products, formOpen, editId, toggleProductForm, editProduct, deleteProduct, confirmKey } = useBerry();
  const editing = products.find((product) => product.id === editId) ?? null;

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "20px 0 8px" }}>
        <h2 style={{ margin: 0 }}>Products ({products.length})</h2>
        {formOpen ? null : (
          <button className="btn" type="button" style={{ padding: "10px 18px" }} onClick={toggleProductForm}>
            + Add product
          </button>
        )}
      </div>
      {formOpen ? <ProductForm key={editing?.id ?? "new"} product={editing} /> : null}
      {products.map((product) => (
        <div className="ci" key={product.id}>
          <Thumb product={product} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="ttl">{product.t}</div>
            <div style={{ color: "var(--mut)", fontSize: 13 }}>
              {product.code || "No code"}
              {product.pdf ? ` · ${product.pdf} PDF` : ""}
              {product.files?.length ? ` · ${product.files.length} file${product.files.length === 1 ? "" : "s"}` : ""}
            </div>
            <div className="price">
              {money(product.p)}
              {product.o ? <span className="old">{money(product.o)}</span> : null}
            </div>
            {product.b ? <span className="pill">Bestseller</span> : null}{" "}
            {(product.tags ?? []).map((tag) => (
              <span className="pill" key={tag}>
                {tag}
              </span>
            ))}
          </div>
          <div className="acts">
            <button className="btn alt sm" type="button" onClick={() => editProduct(product.id)}>
              Edit
            </button>
            <button className="btn alt sm" type="button" onClick={() => deleteProduct(product.id)}>
              {confirmKey === `delp:${product.id}` ? "Tap again to confirm" : "Remove"}
            </button>
          </div>
        </div>
      ))}
    </>
  );
}

function ProductForm({ product }: { product: Product | null }) {
  const { saveProduct, toggleProductForm, say } = useBerry();
  const pictureRef = useRef<HTMLInputElement>(null);
  const documentRef = useRef<HTMLInputElement>(null);
  const [discountOn, setDiscountOn] = useState(Boolean(product?.o));
  const [bestseller, setBestseller] = useState(Boolean(product?.b));
  const [images, setImages] = useState<string[]>(product?.imgs ?? []);
  const [files, setFiles] = useState<ProductFile[]>(product?.files ?? []);
  const [githubOpen, setGithubOpen] = useState(false);
  const [githubUrl, setGithubUrl] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    saveProduct({
      code: String(data.get("code") || ""),
      name: String(data.get("name") || ""),
      price: String(data.get("price") || ""),
      discountOn,
      discount: String(data.get("discount") || ""),
      description: String(data.get("description") || ""),
      included: String(data.get("included") || ""),
      perfect: String(data.get("perfect") || ""),
      benefits: String(data.get("benefits") || ""),
      pdfs: String(data.get("pdfs") || ""),
      tags: String(data.get("tags") || ""),
      bestseller,
      images,
      files,
    });
  }

  function addGithub() {
    const result = githubDocument(githubUrl);
    if ("error" in result) {
      say(result.error);
      return;
    }
    setFiles((current) => [...current, result]);
    setGithubUrl("");
    setGithubOpen(false);
  }

  return (
    <form className="rv" onSubmit={onSubmit}>
      <b>{product ? "Edit product" : "Add product"}</b>
      <Field label="Product code" name="code" placeholder="BS-001" defaultValue={product?.code ?? ""} />
      <Field label="Name" name="name" placeholder="Product name" defaultValue={product?.t ?? ""} />
      <Field
        label="Price ($)"
        name="price"
        placeholder="0.00"
        defaultValue={product ? String(product.o || product.p) : ""}
      />
      <SwitchRow label="Discount" checked={discountOn} onToggle={() => setDiscountOn((value) => !value)} />
      {discountOn ? (
        <div>
          <Field
            label="Discount price ($)"
            name="discount"
            placeholder="0.00"
            defaultValue={product?.o ? String(product.p) : ""}
          />
        </div>
      ) : null}
      <Field
        label="Description"
        name="description"
        placeholder="Describe the product"
        defaultValue={product?.d ?? ""}
        multiline
      />
      <Field
        label="What's included (one point per line)"
        name="included"
        placeholder={"2 PDF files\n500+ unique pages"}
        defaultValue={(product?.included ?? []).join("\n")}
        multiline
      />
      <Field
        label="Perfect for (one point per line)"
        name="perfect"
        placeholder={"Kids aged 3 to 10\nRainy days"}
        defaultValue={(product?.perfect ?? []).join("\n")}
        multiline
      />
      <Field
        label="Benefits (one point per line)"
        name="benefits"
        placeholder={"Easy to print\nInstant download"}
        defaultValue={(product?.benefits ?? []).join("\n")}
        multiline
      />
      <Field
        label="Number of PDFs included"
        name="pdfs"
        placeholder="1"
        defaultValue={product?.pdf ? String(product.pdf) : ""}
      />
      <Field
        label="Tags"
        name="tags"
        placeholder="coloring, kids, printable"
        defaultValue={(product?.tags ?? []).join(", ")}
      />
      <SwitchRow label="Bestseller" checked={bestseller} onToggle={() => setBestseller((value) => !value)} />
      <div className="upload">
        <div>
          <b>Pictures</b>
          <small>{images.length} of 3</small>
        </div>
        <button
          className="btn alt sm"
          type="button"
          disabled={images.length >= 3}
          onClick={() => pictureRef.current?.click()}
        >
          Choose pictures
        </button>
        <input
          ref={pictureRef}
          id="pcp"
          hidden
          type="file"
          accept="image/*"
          multiple
          onChange={(event) => {
            const picked = event.target.files;
            event.target.value = "";
            if (!picked?.length) return;
            const room = 3 - images.length;
            if (room <= 0) {
              say("You can add up to 3 pictures.");
              return;
            }
            void readImages(picked, room).then((next) => setImages((current) => [...current, ...next].slice(0, 3)));
          }}
        />
      </div>
      <div className="thumbs" id="pv-p">
        {images.map((src) => (
          <span className="thumb" key={src}>
            <img src={src} alt="" />
            <button type="button" aria-label="Remove picture" onClick={() => setImages((current) => current.filter((item) => item !== src))}>
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="upload">
        <div>
          <b>Product documents</b>
          <small>PDF, Word, Excel, PowerPoint</small>
        </div>
        <div className="upload-actions">
          <button className="btn alt sm" type="button" onClick={() => documentRef.current?.click()}>
            From this device
          </button>
          <button className="btn alt sm" type="button" onClick={() => setGithubOpen((open) => !open)}>
            GitHub link
          </button>
        </div>
        <input
          ref={documentRef}
          hidden
          type="file"
          accept={DOCUMENT_ACCEPT}
          multiple
          onChange={(event) => {
            const picked = event.target.files;
            event.target.value = "";
            if (!picked?.length) return;
            void Promise.all(Array.from(picked).map((file) => readDocument(file))).then((results) => {
              const added: ProductFile[] = [];
              results.forEach((result) => {
                if ("error" in result) say(result.error);
                else added.push(result);
              });
              if (added.length) setFiles((current) => [...current, ...added]);
            });
          }}
        />
      </div>
      {githubOpen ? (
        <div className="row" style={{ marginBottom: 12 }}>
          <input
            className="fld"
            value={githubUrl}
            onChange={(event) => setGithubUrl(event.target.value)}
            placeholder="https://github.com/owner/repo/blob/main/file.pdf"
            aria-label="GitHub file link"
          />
          <button className="btn" type="button" style={{ flex: "none" }} onClick={addGithub}>
            Add link
          </button>
        </div>
      ) : null}
      {files.map((file) => (
        <div className="doc" key={file.id}>
          <span className="kind">{file.kind}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="ttl">{file.name}</div>
            <div style={{ color: "var(--mut)", fontSize: 13 }}>{file.source === "github" ? "GitHub" : "This device"}</div>
          </div>
          <button className="btn alt sm" type="button" onClick={() => setFiles((current) => current.filter((item) => item.id !== file.id))}>
            Remove
          </button>
        </div>
      ))}
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn alt" type="button" onClick={toggleProductForm}>
          Cancel
        </button>
        <button className="btn" type="submit">
          {product ? "Save changes" : "Save product"}
        </button>
      </div>
    </form>
  );
}

function UsersPanel() {
  const {
    session,
    userFilter,
    userFormOpen,
    editEmail,
    setUserFilter,
    toggleUserForm,
    toggleEditUser,
    addUser,
    saveUser,
    removeUser,
    confirmKey,
  } = useBerry();
  const filters = ["All", "Admin", "Client"] as const;
  const visible = session.users.filter((user) => userFilter === "All" || (user.r || "Client") === userFilter);

  function onAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void addUser(
      String(data.get("name") || ""),
      String(data.get("email") || ""),
      String(data.get("password") || ""),
      String(data.get("role") || "Client"),
    );
  }

  return (
    <>
      <div className="chips">
        {filters.map((filter) => {
          const count = session.users.filter((user) => filter === "All" || (user.r || "Client") === filter).length;
          return (
            <button
              key={filter}
              className="chip"
              type="button"
              aria-pressed={userFilter === filter}
              onClick={() => setUserFilter(filter)}
            >
              {filter} ({count})
            </button>
          );
        })}
      </div>
      {userFormOpen ? (
        <form className="rv" onSubmit={onAdd}>
          <b>Add user</b>
          <Field label="Name" name="name" placeholder="Full name" />
          <Field label="Email" name="email" placeholder="name@example.com" type="email" autoComplete="email" />
          <PasswordField id="up" name="password" label="Password" placeholder="6 characters or more" autoComplete="new-password" />
          <label htmlFor="ur" style={{ display: "block", margin: "12px 0 4px", fontWeight: 600 }}>
            Role
          </label>
          <select id="ur" name="role" className="fld" defaultValue="Client">
            <option>Client</option>
            <option>Admin</option>
          </select>
          <div className="row" style={{ marginTop: 16 }}>
            <button className="btn alt" type="button" onClick={toggleUserForm}>
              Cancel
            </button>
            <button className="btn" type="submit">
              Add user
            </button>
          </div>
        </form>
      ) : (
        <button className="btn block" type="button" onClick={toggleUserForm}>
          + Add user
        </button>
      )}
      {visible.map((user) => {
        const role = user.r || "Client";
        const editing = editEmail === user.e;
        return (
          <div className="ci" style={{ flexWrap: "wrap" }} key={user.e}>
            <span className="avatar" style={{ width: 44, height: 44, fontSize: 18 }}>
              {user.n[0] || "?"}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <b>{user.n}</b>
              <div className="ttl" style={{ color: "var(--mut)", fontSize: 13 }}>
                {user.e} · {user.o || 0} orders
              </div>
              <span className={`pill${role === "Admin" ? " g" : ""}`}>{role}</span>
            </div>
            <div className="acts">
              <button className="btn alt sm" type="button" onClick={() => toggleEditUser(user.e)}>
                Edit
              </button>
              <button className="btn alt sm" type="button" onClick={() => removeUser(user.e)}>
                {confirmKey === `user:${user.e}` ? "Tap again to confirm" : "Remove"}
              </button>
            </div>
            {editing ? (
              <EditUser email={user.e} name={user.n} role={role} onSave={saveUser} onCancel={() => toggleEditUser(user.e)} />
            ) : null}
          </div>
        );
      })}
    </>
  );
}

function EditUser({
  email,
  name,
  role,
  onSave,
  onCancel,
}: {
  email: string;
  name: string;
  role: string;
  onSave: (email: string, role: string, password: string) => Promise<void>;
  onCancel: () => void;
}) {
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void onSave(email, String(data.get("role") || role), String(data.get("password") || ""));
  }

  return (
    <form className="rv" style={{ width: "100%", marginBottom: 0 }} onSubmit={onSubmit}>
      <b>Edit {name}</b>
      <label htmlFor="er" style={{ display: "block", margin: "12px 0 4px", fontWeight: 600 }}>
        Role
      </label>
      <select id="er" name="role" className="fld" defaultValue={role}>
        <option>Client</option>
        <option>Admin</option>
      </select>
      <PasswordField
        id="ep"
        name="password"
        label="New password (optional)"
        placeholder="Leave blank to keep it"
        autoComplete="new-password"
      />
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn alt" type="button" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn" type="submit">
          Save
        </button>
      </div>
    </form>
  );
}

function ReviewsPanel() {
  const { session, products, confirmKey, saveReview, deleteReview } = useBerry();
  const [filter, setFilter] = useState("all");
  const [editingId, setEditingId] = useState("");

  const reviews = session.reviews.filter((review): review is Review & { id: string } => Boolean(review.id));
  const productIds = [...new Set(reviews.map((review) => review.i))];
  const groups = productIds
    .map((id) => ({
      product: findProduct(products, id),
      items: reviews.filter((review) => review.i === id),
    }))
    .sort((a, b) => b.items.length - a.items.length);
  const activeFilter = filter === "all" || productIds.includes(Number(filter)) ? filter : "all";
  const visible = activeFilter === "all" ? groups : groups.filter((group) => String(group.product.id) === activeFilter);

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "20px 0 8px" }}>
        <h2 style={{ margin: 0 }}>Reviews ({reviews.length})</h2>
      </div>
      <p style={{ color: "var(--mut)", marginTop: 0 }}>Reviews are grouped by product. Edit or remove any of them.</p>
      {groups.length ? (
        <>
          <label htmlFor="rf" style={{ display: "block", margin: "12px 0 4px", fontWeight: 600 }}>
            Product
          </label>
          <select id="rf" className="fld" value={activeFilter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">All products ({reviews.length})</option>
            {groups.map((group) => (
              <option key={group.product.id} value={String(group.product.id)}>
                {group.product.t} ({group.items.length})
              </option>
            ))}
          </select>
        </>
      ) : null}
      {visible.length ? (
        visible.map((group) => {
          const average = group.items.reduce((sum, review) => sum + review.s, 0) / group.items.length;
          return (
            <section key={group.product.id} style={{ marginTop: 18 }}>
              <div className="ci" style={{ borderBottom: 0, paddingBottom: 4 }}>
                <Thumb product={group.product} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="ttl">{group.product.t}</div>
                  <div style={{ color: "var(--mut)", fontSize: 14 }}>
                    {average.toFixed(1)} average · {group.items.length} review{group.items.length === 1 ? "" : "s"}
                  </div>
                </div>
              </div>
              {group.items.map((review) =>
                editingId === review.id ? (
                  <ReviewEditForm
                    key={review.id}
                    review={review}
                    onCancel={() => setEditingId("")}
                    onSave={(changes) => {
                      saveReview(review.id, changes);
                      setEditingId("");
                    }}
                  />
                ) : (
                  <div className="rv" key={review.id}>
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
                      <b>{review.n || "Customer"}</b> · <span style={{ color: "var(--mut)" }}>{review.d}</span>
                    </p>
                    <div className="row" style={{ marginTop: 12 }}>
                      <button className="btn alt sm" type="button" onClick={() => setEditingId(review.id)}>
                        Edit
                      </button>
                      <button className="btn alt sm" type="button" onClick={() => deleteReview(review.id)}>
                        {confirmKey === `rev:${review.id}` ? "Tap again to confirm" : "Remove"}
                      </button>
                    </div>
                  </div>
                ),
              )}
            </section>
          );
        })
      ) : (
        <p style={{ color: "var(--mut)" }}>No reviews yet.</p>
      )}
    </>
  );
}

function ReviewEditForm({
  review,
  onSave,
  onCancel,
}: {
  review: Review;
  onSave: (changes: { rating: number; text: string; name: string }) => void;
  onCancel: () => void;
}) {
  const [rating, setRating] = useState(review.s);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSave({
      rating,
      text: String(data.get("text") || ""),
      name: String(data.get("name") || ""),
    });
  }

  return (
    <form className="rv" onSubmit={onSubmit}>
      <b>Edit review</b>
      <Field label="Name" name="name" id="re-name" placeholder="Customer name" defaultValue={review.n ?? ""} />
      <label style={{ display: "block", margin: "12px 0 4px", fontWeight: 600 }}>Rating</label>
      <StarPicker value={rating} onChange={setRating} />
      <Field label="Review" name="text" id="re-text" placeholder="Review text" defaultValue={review.t} multiline />
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn alt" type="button" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn" type="submit">
          Save
        </button>
      </div>
    </form>
  );
}

function HelpPanel() {
  const { session, confirmKey, removeRequest } = useBerry();
  const help = session.requests.filter((item) => item.kind === "help");
  const forgot = session.requests.filter((item) => item.kind === "forgot");

  return (
    <>
      <section>
        <h2 style={{ marginTop: 20 }}>Help ({help.length})</h2>
        <p style={{ color: "var(--mut)", marginTop: 0 }}>Messages sent from the Help and support page.</p>
        {help.length ? (
          help.map((item) => (
            <div className="rv" key={item.id}>
              <b>{item.subject}</b>
              <p style={{ marginBottom: 0 }}>{item.message}</p>
              <p style={{ margin: "8px 0 0", color: "var(--mut)", fontSize: 13 }}>{ago(item.ts)}</p>
              <button className="btn alt sm" type="button" style={{ marginTop: 12 }} onClick={() => removeRequest(item.id)}>
                {confirmKey === `req:${item.id}` ? "Tap again to confirm" : "Remove"}
              </button>
            </div>
          ))
        ) : (
          <p style={{ color: "var(--mut)" }}>No help messages yet.</p>
        )}
      </section>
      <section>
        <h2>Forgot password ({forgot.length})</h2>
        <p style={{ color: "var(--mut)", marginTop: 0 }}>Emails sent from the Forgot password page.</p>
        {forgot.length ? (
          forgot.map((item) => (
            <div className="rv" key={item.id}>
              <b>{item.email}</b>
              <p style={{ margin: "8px 0 0", color: "var(--mut)", fontSize: 13 }}>{ago(item.ts)}</p>
              <button className="btn alt sm" type="button" style={{ marginTop: 12 }} onClick={() => removeRequest(item.id)}>
                {confirmKey === `req:${item.id}` ? "Tap again to confirm" : "Remove"}
              </button>
            </div>
          ))
        ) : (
          <p style={{ color: "var(--mut)" }}>No password requests yet.</p>
        )}
      </section>
    </>
  );
}

function DiscussionsPanel() {
  const { session, discussEmail, openDiscussion, closeDiscussion, replyDiscussion } = useBerry();
  const clients = session.users.filter((user) => (user.r || "Client") !== "Admin");
  const byEmail = new Map(clients.map((user) => [user.e, user]));

  const rows = Object.entries(session.threads)
    .map(([email, messages]) => {
      const user = byEmail.get(email);
      const msgs = messages?.length ? messages : threadMessages(session.threads, email);
      const last = msgs[msgs.length - 1];
      return {
        email,
        name: user?.n || email.split("@")[0],
        user,
        msgs,
        last,
        waiting: last?.f === "u",
      };
    })
    .sort((a, b) => (b.last?.ts ?? 0) - (a.last?.ts ?? 0));

  if (discussEmail) {
    const open =
      rows.find((row) => row.email === discussEmail) ??
      (() => {
        const user = byEmail.get(discussEmail);
        const msgs = threadMessages(session.threads, discussEmail);
        return {
          email: discussEmail,
          name: user?.n || discussEmail.split("@")[0],
          msgs,
        };
      })();

    return (
      <DiscussionChat
        name={open.name}
        email={open.email}
        messages={open.msgs}
        onBack={closeDiscussion}
        onReply={(text) => replyDiscussion(open.email, text)}
      />
    );
  }

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "20px 0 8px" }}>
        <h2 style={{ margin: 0 }}>Discussions ({rows.length})</h2>
      </div>
      <p style={{ color: "var(--mut)", marginTop: 0 }}>Open a client conversation and answer their message.</p>
      {rows.length ? (
        rows.map((row) => (
          <button
            className="ci"
            key={row.email}
            type="button"
            style={{ width: "100%", textAlign: "left", cursor: "pointer", background: "none", border: 0, borderBottom: "1px solid var(--line)", font: "inherit", color: "inherit" }}
            onClick={() => openDiscussion(row.email)}
          >
            <span className="avatar" style={{ width: 44, height: 44, fontSize: 18 }}>
              {(row.name[0] || "?").toUpperCase()}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
                <b>{row.name}</b>
                {row.last ? (
                  <span style={{ color: "var(--mut)", fontSize: 12, flex: "none" }}>{ago(row.last.ts)}</span>
                ) : null}
              </div>
              <div className="ttl" style={{ color: "var(--mut)", fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {row.last ? `${row.last.f === "o" ? "You: " : ""}${row.last.t}` : "No messages yet"}
              </div>
              {row.waiting ? <span className="pill">Needs reply</span> : null}
            </div>
          </button>
        ))
      ) : (
        <p style={{ color: "var(--mut)" }}>No client discussions yet.</p>
      )}
      {clients
        .filter((user) => !session.threads[user.e]?.length)
        .map((user) => (
          <button
            className="ci"
            key={`start-${user.e}`}
            type="button"
            style={{ width: "100%", textAlign: "left", cursor: "pointer", background: "none", border: 0, borderBottom: "1px solid var(--line)", font: "inherit", color: "inherit" }}
            onClick={() => openDiscussion(user.e)}
          >
            <span className="avatar" style={{ width: 44, height: 44, fontSize: 18 }}>
              {(user.n[0] || "?").toUpperCase()}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <b>{user.n}</b>
              <div className="ttl" style={{ color: "var(--mut)", fontSize: 13 }}>
                Start a discussion
              </div>
            </div>
          </button>
        ))}
    </>
  );
}

function DiscussionChat({
  name,
  email,
  messages,
  onBack,
  onReply,
}: {
  name: string;
  email: string;
  messages: Message[];
  onBack: () => void;
  onReply: (text: string) => void;
}) {
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onReply(String(data.get("message") || ""));
    event.currentTarget.reset();
  }

  return (
    <>
      <div className="owner" style={{ marginTop: 12 }}>
        <button
          className="backb"
          type="button"
          aria-label="Back to discussions"
          onClick={onBack}
          style={{ width: 40, height: 40, marginRight: 4 }}
        >
          <span aria-hidden="true">‹</span>
        </button>
        <span className="avatar" style={{ width: 48, height: 48, fontSize: 20 }}>
          {(name[0] || "?").toUpperCase()}
        </span>
        <div>
          <b>{name}</b>
          <div style={{ color: "var(--mut)", fontSize: 14 }}>{email}</div>
        </div>
      </div>
      <div className="chat">
        {messages.map((message, index) => {
          const bubble = (
            <div className={`b ${message.f === "o" ? "u" : "o"}`} key={`${message.ts}-${index}`}>
              {message.t}
              <small>{ago(message.ts)}</small>
            </div>
          );
          return message.f === "u" ? (
            <div className="mr" key={`${message.ts}-${index}`}>
              <span className="avatar" style={{ width: 32, height: 32, fontSize: 14 }}>
                {(name[0] || "?").toUpperCase()}
              </span>
              {bubble}
            </div>
          ) : (
            bubble
          );
        })}
      </div>
      <form className="row" onSubmit={onSubmit}>
        <input className="fld" name="message" placeholder="Write your answer" aria-label="Answer" />
        <button className="btn" type="submit" style={{ flex: "none" }}>
          Answer
        </button>
      </form>
    </>
  );
}
