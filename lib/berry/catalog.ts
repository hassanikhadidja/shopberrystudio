import type { Product } from "./types";

export type DetailBlock = { title: string; text?: string; items?: string[] };

/** Fixed sections shown at the end of every full description. */
export const POLICY_BLOCKS: DetailBlock[] = [
  {
    title: "How to download",
    items: [
      "Complete your payment at checkout.",
      "Open You, then Downloads.",
      "Tap Download and save the PDF files.",
      "Print at home in A4 or Letter size.",
    ],
  },
  {
    title: "Refund and cancellation policy",
    text: "Digital files are delivered instantly, so refunds are limited. If a file is damaged, incomplete or not as described, contact support and we will help with a replacement or another fair solution.",
  },
  {
    title: "Terms and usage",
    text: "Your purchase gives you a personal, non-transferable license to download and print these files for personal use. Do not resell, share, redistribute or claim the designs as your own. Read our Terms of Use for the full rules.",
  },
];

/** One sample printable, with the original coloring-pack artwork. */
export const CATALOG: Product[] = [
  {
    id: 3,
    t: "500+ Coloring Pages Pack",
    r: "5.0 (2)",
    p: 2.12,
    o: 7.07,
    e: "🎨",
    c: "linear-gradient(135deg,#ffd45e,#ff7a59 55%,#b05cf0)",
    b: true,
    code: "BS-003",
    pdf: 2,
    tags: ["coloring", "kids", "printable"],
    d: "Step into a world of fun with the 500+ Coloring Pages Pack! Castles, astronauts, dinosaurs, animals and many more themes are waiting to be brought to life with your favorite colors. Print at home in A4 or Letter format. Every page has bold lines and large areas to color, designed for kids aged 3 to 10.",
    included: ["2 PDF files", "500+ unique coloring pages", "A4 and Letter sizes", "Personal use license"],
    perfect: [
      "Kids aged 3 to 10",
      "Rainy days and quiet time",
      "Birthday parties and playdates",
      "Parents looking for screen-free activities",
    ],
    benefits: [
      "Bold lines and big areas that are easy to color",
      "Builds focus, creativity and fine motor skills",
      "Print as many times as you like at home",
      "Instant download after payment",
    ],
    added: Date.parse("2026-11-27T12:00:00"),
  },
];

export const PCOL = [
  "linear-gradient(160deg,#cfd9ee,#f3ece0)",
  "linear-gradient(160deg,#2b2b34,#6d5a48)",
  "linear-gradient(135deg,#ffd45e,#ff7a59 55%,#b05cf0)",
  "linear-gradient(160deg,#e8d9c3,#b98a5e)",
  "linear-gradient(160deg,#4a3b2a,#c9b58f)",
  "linear-gradient(160deg,#2f7d5a,#c8392b)",
  "linear-gradient(160deg,#a8d4e6,#f0e1c2)",
  "linear-gradient(160deg,#9fd8ff,#ffe27a)",
];

export const CATEGORIES: [string, string, number][] = [
  ["🆕", "New arrivals", 5],
  ["⭐", "Rising talents", 3],
  ["🏆", "Top 100 best sellers", 2],
  ["🏷️", "Deals", 0],
  ["🏠", "Home & living", 4],
  ["💍", "Jewelry", 6],
  ["gift", "Gifts", 5],
  ["🏺", "Decor", 3],
  ["🐾", "Pet supplies", 1],
];

export const HOLIDAYS: [string, string, number][] = [
  ["🎁", "Our holiday guides", 0],
  ["🎄", "Cozy Christmas picks", 5],
  ["🏠", "Christmas decor that celebrates your life", 3],
  ["🕎", "Hanukkah finds", 6],
  ["🧦", "Creative Christmas stockings", 7],
  ["📅", "Advent calendars", 4],
];

export const INTERESTS: [string, string][] = [
  ["👛", "Nostalgia lovers"],
  ["🍵", "Tea lovers"],
  ["🏓", "Pickleball fans"],
  ["🥣", "Matcha drinkers"],
  ["🧘", "Yogis"],
  ["📒", "Scrapbookers"],
];

export const NAV = [
  ["home", "home", "Home"],
  ["browse", "search", "Shop"],
  ["fav", "heart", "Favorites"],
  ["account", "user", "You"],
  ["cart", "cart", "Cart"],
] as const;

export const ACCOUNT_LINKS = [
  ["Dashboard", "dashboard"],
  ["Messages", "messages"],
  ["Notifications and deals", "notifications"],
  ["Help and support", "support"],
] as const;

export const SUB_ROUTES = [
  "login",
  "signup",
  "messages",
  "notifications",
  "support",
  "reviews",
  "downloads",
  "purchases",
  "giftcards",
  "dashboard",
];
