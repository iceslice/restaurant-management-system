import { useState } from "react";
import { api, errorMessage } from "../../api/client";
import { EmptyState, ErrorMessage, Loader } from "../../components/States";
import StatusBadge from "../../components/StatusBadge";
import { useFetch } from "../../hooks/useFetch";
import { dateTime, money } from "../../utils/format";

export default function Payments() {
  const [status, setStatus] = useState("");
  const [actionError, setActionError] = useState("");
  const { data, loading, error, reload } = useFetch(
    () => api.get("/payments/", { params: { status: status || undefined } }),
    [status]
  );

  async function markPaid(payment) {
    setActionError("");
    try {
      await api.post(`/orders/${payment.order}/pay/`);
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  }

  return (
    <>
      <h1>Payments</h1>
      <div className="toolbar">
        <select aria-label="Filter by payment status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All payments</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
        </select>
      </div>
      <ErrorMessage message={actionError} />
      {loading && !data && <Loader />}
      <ErrorMessage message={error} onRetry={reload} />
      {data && data.length === 0 && <EmptyState>No payments found.</EmptyState>}
      {data && data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Order</th><th>Customer</th><th>Method</th><th className="num">Amount</th><th>Payment</th><th>Paid at</th><th /></tr></thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.id}>
                  <td>{p.order_number} <StatusBadge status={p.order_status} /></td>
                  <td>{p.customer_name}</td><td>{p.method_display}</td>
                  <td className="num">{money(p.amount)}</td>
                  <td><StatusBadge status={p.status} label={p.status_display} /></td>
                  <td>{p.paid_at ? dateTime(p.paid_at) : "-"}</td>
                  <td>{p.status === "pending" && p.order_status !== "cancelled" &&
                    <button className="btn btn-sm" onClick={() => markPaid(p)}>Mark as paid</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
