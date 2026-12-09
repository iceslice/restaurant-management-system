import { useState } from "react";
import { api, errorMessage } from "../../api/client";
import { EmptyState, ErrorMessage, Loader } from "../../components/States";
import StatusBadge from "../../components/StatusBadge";
import { useFetch } from "../../hooks/useFetch";
import { STATUS_LABELS, dateTime, money, nextStatuses } from "../../utils/format";

export default function Orders() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(null);
  const [actionError, setActionError] = useState("");
  const { data, loading, error, reload } = useFetch(
    () => api.get("/orders/", { params: { status: status || undefined, search: search || undefined } }),
    [status, search]
  );

  async function changeStatus(order, next) {
    if (!next) return;
    if (next === "cancelled" && !window.confirm(`Cancel order ${order.order_number}?`)) return;
    setActionError("");
    try {
      await api.patch(`/orders/${order.id}/status/`, { status: next });
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  }

  async function markPaid(order) {
    setActionError("");
    try {
      await api.post(`/orders/${order.id}/pay/`);
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  }

  return (
    <>
      <h1>Orders</h1>
      <div className="toolbar">
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <input type="search" aria-label="Search orders" placeholder="Order number or customer" value={search}
          onChange={(e) => setSearch(e.target.value)} />
        <button className="btn btn-ghost" style={{ color: "var(--pine)" }} onClick={reload}>Refresh</button>
      </div>
      <ErrorMessage message={actionError} />
      {loading && !data && <Loader />}
      <ErrorMessage message={error} onRetry={reload} />
      {data && data.length === 0 && <EmptyState>No orders match.</EmptyState>}
      {data && data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Order</th><th>Customer</th><th>Table</th><th>Placed</th><th className="num">Total</th>
                <th>Payment</th><th>Status</th><th>Move to</th></tr>
            </thead>
            <tbody>
              {data.map((o) => (
                <FragmentRow key={o.id} order={o} open={open === o.id}
                  onToggle={() => setOpen(open === o.id ? null : o.id)}
                  onStatus={changeStatus} onPaid={markPaid} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function FragmentRow({ order: o, open, onToggle, onStatus, onPaid }) {
  const options = nextStatuses(o.status);
  const canMarkPaid = o.payment.status === "pending" && o.status !== "cancelled";
  return (
    <>
      <tr>
        <td><button className="btn btn-sm btn-ghost" style={{ color: "var(--pine)" }} onClick={onToggle}
          aria-expanded={open}>{o.order_number}</button></td>
        <td>{o.customer_name}</td>
        <td>{o.table_number ? `Table ${o.table_number}` : "Takeaway"}</td>
        <td>{dateTime(o.created_at)}</td>
        <td className="num">{money(o.total)}</td>
        <td><StatusBadge status={o.payment.status} label={`${o.payment.method_display}: ${o.payment.status_display}`} /></td>
        <td><StatusBadge status={o.status} /></td>
        <td>
          {options.length === 0 ? <span className="muted">Final</span> : (
            <select aria-label={`Change status of ${o.order_number}`} value="" onChange={(e) => onStatus(o, e.target.value)}>
              <option value="">Choose...</option>
              {options.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            </select>
          )}
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan="8">
            <strong>Items</strong>
            <ul style={{ margin: ".25rem 0 .75rem" }}>
              {o.items.map((i) => <li key={i.id}>{i.quantity} x {i.food_name} at {money(i.unit_price)} = {money(i.line_total)}</li>)}
            </ul>
            {o.notes && <p>Note: {o.notes}</p>}
            <p className="muted">Subtotal {money(o.subtotal)} + tax {money(o.tax)} = {money(o.total)}. Contact: {o.customer_email} {o.customer_phone}</p>
            {canMarkPaid && <button className="btn btn-sm" onClick={() => onPaid(o)}>Mark as paid</button>}
          </td>
        </tr>
      )}
    </>
  );
}
