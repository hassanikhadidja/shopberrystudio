export type SalesPoint = { label: string; title: string; count: number };

type Stamp = { ts: number };

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function weekSales(purchases: Stamp[], now = new Date()): SalesPoint[] {
  const start = startOfDay(now);
  const weekday = start.getDay();
  start.setDate(start.getDate() - (weekday === 0 ? 6 : weekday - 1));
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    const end = new Date(day);
    end.setDate(day.getDate() + 1);
    const count = purchases.filter((order) => order.ts >= day.getTime() && order.ts < end.getTime()).length;
    return {
      label: day.toLocaleDateString("en", { weekday: "short" }),
      title: day.toLocaleDateString("en", { weekday: "long", month: "short", day: "numeric" }),
      count,
    };
  });
}

export function monthSales(purchases: Stamp[], now = new Date()): SalesPoint[] {
  const year = now.getFullYear();
  return Array.from({ length: 12 }, (_, month) => {
    const count = purchases.filter((order) => {
      const date = new Date(order.ts);
      return date.getFullYear() === year && date.getMonth() === month;
    }).length;
    const date = new Date(year, month, 1);
    return {
      label: date.toLocaleDateString("en", { month: "short" }),
      title: date.toLocaleDateString("en", { month: "long", year: "numeric" }),
      count,
    };
  });
}
