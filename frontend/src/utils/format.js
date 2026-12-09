const formatter = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: import.meta.env.VITE_CURRENCY || "USD",
});

export const money = (value) => formatter.format(Number(value || 0));

export const dateTime = (iso) =>
  new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

export const ORDER_FLOW = ["pending", "confirmed", "preparing", "ready", "completed"];

export const STATUS_LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "mobile_banking", label: "Mobile Banking" },
];

/** Statuses an order may move to from `current` (mirrors the backend rule). */
export function nextStatuses(current) {
  if (current === "completed" || current === "cancelled") return [];
  return [...ORDER_FLOW.slice(ORDER_FLOW.indexOf(current) + 1), "cancelled"];
}

export const homePathFor = (user) => {
  if (!user) return "/login";
  return user.role === "customer" ? "/menu" : "/admin";
};
