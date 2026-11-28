import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL || "ilyana.mokrani@gmail.com";

const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((time) => now - time < 60_000);
  if (recent.length >= 8) return true;
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return NextResponse.json({ ok: true });

  let body: { type?: string; name?: string; email?: string; subject?: string; message?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const type = body.type === "register" || body.type === "message" ? body.type : "";
  if (!type) return NextResponse.json({ error: "Unknown notice" }, { status: 400 });

  const name = String(body.name || "Guest").slice(0, 120);
  const email = String(body.email || "").slice(0, 160);
  const subject = String(body.subject || "").slice(0, 160);
  const message = String(body.message || "").slice(0, 4000);
  const title =
    type === "register" ? "Berry Studio — new user registered" : "Berry Studio — new message";
  const text =
    type === "register"
      ? `${name} (${email || "no email"}) just created an account.`
      : `${name} (${email || "guest"}) sent a message${subject ? `: ${subject}` : ""}.\n\n${message}`;

  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.replace(/\s+/g, "");
  if (!user || !pass) {
    console.error("Notification email skipped: set SMTP_USER and SMTP_PASS");
    return NextResponse.json({ ok: true });
  }

  try {
    const port = Number(process.env.SMTP_PORT || 465);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port,
      secure: port !== 587,
      auth: { user, pass },
    });
    await transporter.sendMail({
      from: `"Berry Studio" <${user}>`,
      to: NOTIFY_EMAIL,
      replyTo: email || undefined,
      subject: title,
      text,
    });
  } catch (error) {
    console.error("Notification email failed", error);
  }

  return NextResponse.json({ ok: true });
}
