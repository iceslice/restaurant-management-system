import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, errorMessage } from "../api/client";
import { ErrorMessage, Loader } from "../components/States";
import StatusBadge from "../components/StatusBadge";
import { useFetch } from "../hooks/useFetch";
import { ORDER_FLOW, STATUS_LABELS, dateTime, money } from "../utils/format";

export default function OrderDetails() {
  const { id } = useParams();
  const { data: order, loading, error, reload } = useFetch(() => api.get(`/orders/${id}/`), [id]);
  const [payError, setPayError] = useState("");
  const [paying, setPaying] = useState(false);

  // Refresh every 15 seconds so the customer sees status changes without reloading.
  useEffect(() => {
    const timer = setInterval(reload, 15000);
    return () => clearInterval(timer);
  });

  async function payNow() {
    setPaying(true);
    setPayError("");
    try {
      await api.post(`/orders/${id}/pay/`);
      reload();
    } catch (err) {
      setPayError(errorMessage(err));
    } finally {
      setPaying(false);
    }
  }

  if (loading && !order) return <Loader />;
  if (error && !order) {
    return <div className="container page"><ErrorMessage message={error} onRetry={reload} />
      <Link to="/orders">Back to my orders</Link></div>;
  }

  const stepIndex = ORDER_FLOW.indexOf(order.status);
  const canPay = order.payment.status === "pending" && order.status !== "cancelled";

  return (
    <div className="container page">
      <p className="no-print"><Link to="/orders">Back to my orders</Link></p>
      <h1>Order {order.order_number}</h1>
      <p className="muted">
        Placed {dateTime(order.created_at)}
        {order.table_number ? ` - Table ${order.table_number}` : " - Takeaway"}
      </p>

      {order.status === "cancelled" ? (
        <p><StatusBadge status="cancelled" /> This order was cancelled.</p>
      ) : (
        <div className="tracker no-print" aria-label="Order progress">
          {ORDER_FLOW.map((s, i) => (
            <span key={s} className={i < stepIndex ? "done" : i === stepIndex ? "now" : ""}>
              {STATUS_LABELS[s]}
            </span>
          ))}
        </div>
      )}

      <section className="panel bill">
        <h2>Bill</h2>
        <div className="table-wrap" style={{ border: 0 }}>
          <table>
            <thead>
              <tr><th>Item</th><th className="num">Qty</th><th className="num">Unit price</th><th className="num">Amount</th></tr>
            </thead>
            <tbody>
              {order.items.map((i) => (
                <tr key={i.id}>
                  <td>{i.food_name}</td>
                  <td className="num">{i.quantity}</td>
                  <td className="num">{money(i.unit_price)}</td>
                  <td className="num">{money(i.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="summary" style={{ border: 0, padding: ".75rem .9rem" }}>
          <div><span>Subtotal</span><span>{money(order.subtotal)}</span></div>
          <div><span>Tax</span><span>{money(order.tax)}</span></div>
          <div className="grand"><span>Total</span><span>{money(order.total)}</span></div>
        </div>
        <p style={{ marginTop: "1rem" }}>
          Payment: {order.payment.method_display} <StatusBadge status={order.payment.status} label={order.payment.status_display} />
        </p>
        {order.notes && <p className="muted">Note: {order.notes}</p>}
        <ErrorMessage message={payError} />
        <div className="actions no-print">
          {canPay && (
            <button className="btn btn-accent" onClick={payNow} disabled={paying}>
              {paying ? "Paying..." : `Pay ${money(order.total)} now (simulated)`}
            </button>
          )}
          <button className="btn btn-ghost" onClick={() => window.print()}>Print bill</button>
        </div>
      </section>
    </div>
  );
}
