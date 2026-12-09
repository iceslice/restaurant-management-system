import { Link } from "react-router-dom";
import { api } from "../api/client";
import { EmptyState, ErrorMessage, Loader } from "../components/States";
import StatusBadge from "../components/StatusBadge";
import { useFetch } from "../hooks/useFetch";
import { dateTime, money } from "../utils/format";

export default function MyOrders() {
  const { data, loading, error, reload } = useFetch(() => api.get("/orders/"), []);

  return (
    <div className="container page">
      <h1>My orders</h1>
      {loading && <Loader />}
      <ErrorMessage message={error} onRetry={reload} />
      {data && data.length === 0 && (
        <EmptyState>No orders yet. <Link to="/menu">Browse the menu</Link>.</EmptyState>
      )}
      {data && data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Order</th><th>Placed</th><th>Status</th><th>Payment</th><th className="num">Total</th></tr>
            </thead>
            <tbody>
              {data.map((o) => (
                <tr key={o.id}>
                  <td><Link to={`/orders/${o.id}`}>{o.order_number}</Link></td>
                  <td>{dateTime(o.created_at)}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td><StatusBadge status={o.payment.status} label={o.payment.status_display} /></td>
                  <td className="num">{money(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
