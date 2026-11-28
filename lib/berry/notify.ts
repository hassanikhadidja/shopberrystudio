/** Tell the shop owner about a new account or a message. Failures stay silent. */
export function notifyOwner(payload: {
  type: "register" | "message";
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}) {
  void fetch("/api/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => {});
}
