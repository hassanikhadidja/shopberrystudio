import { NextResponse } from "next/server";

type CartItem = {
  id: number;
  name: string;
  price: number;
  quantity?: number;
};

function paddleApiBase() {
  return process.env.NEXT_PUBLIC_PADDLE_ENV === "production"
    ? "https://api.paddle.com"
    : "https://sandbox-api.paddle.com";
}

function toMinorUnits(amount: number) {
  return String(Math.round(amount * 100));
}

export async function POST(request: Request) {
  const apiKey = process.env.PADDLE_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Add PADDLE_API_KEY to your environment to enable Paddle checkout." },
      { status: 503 },
    );
  }

  let body: { items?: CartItem[]; email?: string };
  try {
    body = (await request.json()) as { items?: CartItem[]; email?: string };
  } catch {
    return NextResponse.json({ error: "Invalid checkout request" }, { status: 400 });
  }

  const items = Array.isArray(body.items) ? body.items : [];
  if (!items.length) {
    return NextResponse.json({ error: "Your cart is empty" }, { status: 400 });
  }

  for (const item of items) {
    if (!item?.name || !(item.price > 0) || !(item.id > 0)) {
      return NextResponse.json({ error: "Each item needs an id, name and price" }, { status: 400 });
    }
  }

  const productIds = items.map((item) => item.id).join(",");
  const payload = {
    items: items.map((item) => ({
      quantity: Math.max(1, Math.round(item.quantity ?? 1)),
      price: {
        description: item.name,
        name: item.name,
        unit_price: {
          amount: toMinorUnits(item.price),
          currency_code: "USD",
        },
        product: {
          name: item.name,
          description: `Berry Studio digital product #${item.id}`,
          tax_category: "digital-goods",
          custom_data: {
            product_id: String(item.id),
          },
        },
      },
    })),
    currency_code: "USD",
    custom_data: {
      product_ids: productIds,
      ...(body.email ? { customer_email: body.email } : {}),
    },
  };

  const response = await fetch(`${paddleApiBase()}/transactions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const result = (await response.json()) as {
    data?: { id?: string };
    error?: { detail?: string; documentation_url?: string };
  };

  if (!response.ok || !result.data?.id) {
    return NextResponse.json(
      {
        error: result.error?.detail || "Paddle could not create this checkout",
      },
      { status: response.status >= 400 ? response.status : 502 },
    );
  }

  return NextResponse.json({ transactionId: result.data.id });
}
