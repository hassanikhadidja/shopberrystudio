import { initializePaddle, type Paddle, type CheckoutEventsData } from "@paddle/paddle-js";

export type CheckoutItem = {
  id: number;
  name: string;
  price: number;
  quantity?: number;
};

let paddlePromise: Promise<Paddle | undefined> | null = null;
let onCheckoutComplete: ((data?: CheckoutEventsData) => void) | null = null;

export function paddleConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN);
}

export function getPaddleEnvironment(): "sandbox" | "production" {
  return process.env.NEXT_PUBLIC_PADDLE_ENV === "production" ? "production" : "sandbox";
}

export async function getPaddle() {
  if (typeof window === "undefined") return undefined;
  const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
  if (!token) return undefined;

  if (!paddlePromise) {
    paddlePromise = initializePaddle({
      environment: getPaddleEnvironment(),
      token,
      eventCallback(event) {
        if (event.name === "checkout.completed") {
          onCheckoutComplete?.(event.data);
        }
      },
    });
  }

  return paddlePromise;
}

export async function openPaddleCheckout(options: {
  items: CheckoutItem[];
  email?: string;
  onComplete: (data?: CheckoutEventsData) => void;
}) {
  if (!paddleConfigured()) {
    throw new Error("Add NEXT_PUBLIC_PADDLE_CLIENT_TOKEN to enable Paddle payments.");
  }

  const paddle = await getPaddle();
  if (!paddle) {
    throw new Error("Paddle failed to load. Refresh and try again.");
  }

  const transactionId = await createPaddleTransaction(options.items, options.email);
  onCheckoutComplete = options.onComplete;

  paddle.Checkout.open({
    transactionId,
    ...(options.email ? { customer: { email: options.email } } : {}),
    settings: {
      displayMode: "overlay",
      theme: "light",
    },
  });
}

export async function createPaddleTransaction(items: CheckoutItem[], email?: string) {
  const response = await fetch("/api/paddle/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items, email }),
  });
  const payload = (await response.json()) as {
    transactionId?: string;
    error?: string;
  };
  if (!response.ok || !payload.transactionId) {
    throw new Error(payload.error || "Could not start Paddle checkout");
  }
  return payload.transactionId;
}

export function productIdsFromCheckout(data?: CheckoutEventsData, fallback: number[] = []) {
  const custom = data?.custom_data as Record<string, unknown> | null | undefined;
  const raw = custom?.product_ids;
  if (typeof raw === "string" && raw.trim()) {
    return raw
      .split(",")
      .map((value) => Number.parseInt(value, 10))
      .filter((value) => Number.isFinite(value) && value > 0);
  }
  return fallback;
}
