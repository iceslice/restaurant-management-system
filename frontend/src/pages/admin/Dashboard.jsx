import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { ErrorMessage, Loader } from "../../components/States";
import StatusBadge from "../../components/StatusBadge";
import { useFetch } from "../../hooks/useFetch";
import { STATUS_LABELS, dateTime, money } from "../../utils/format";

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch(() => api.get("/dashboard/"), []);
  if (loading) return <Loader />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  const stats = [
    ["Food items", data.total_foods],
    ["Categories", data.total_categories],
    ["Customers", data.total_customers],
    ["Total orders", data.total_orders],
    ["Orders today", data.todays_orders],
    ["Total sales", money(data.total_sales)],
  ];
  const max = Math.max(...data.sales_last_7_days.map((d) => Number(d.total)), 1);

  return (
    <>
      <h1>Dashboard</h1>
      <div className="stats">
        {stats.map(([label, value]) => (
          <div className="stat" key={label}><b>{value}</b><span>{label}</span></div>
        ))}
      </div>
      <p className="muted">Sales count completed orders only. Cancelled orders are never included.</p>

      <div className="panel">
        <h2>Sales, last 7 days</h2>
        <div className="bars">
          {data.sales_last_7_days.map((d) => (
            <div className="bar-col" key={d.date} title={`${d.date}: ${money(d.total)}`}>
              <span>{money(d.total)}</span>
              <div className="bar" style={{ height: `${(Number(d.total) / max) * 100}%` }} />
              <span>{d.date.slice(5)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <h2>Orders by status</h2>
        <div className="chips">
          {Object.entries(data.orders_by_status).map(([status, n]) => (
            <span className="chip" key={status}>{STATUS_LABELS[status]}: <b>{n}</b></span>
          ))}
        </div>
      </div>

      <h2>Recent orders</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Order</th><th>Customer</th><th>Placed</th><th>Status</th><th className="num">Total</th></tr></thead>
          <tbody>
            {data.recent_orders.map((o) => (
              <tr key={o.id}>
                <td>{o.order_number}</td><td>{o.customer_name}</td><td>{dateTime(o.created_at)}</td>
                <td><StatusBadge status={o.status} /></td><td className="num">{money(o.total)}</td>
              </tr>
            ))}
            {data.recent_orders.length === 0 && <tr><td colSpan="5" className="muted">No orders yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <p><Link to="/admin/orders">See all orders</Link></p>
    </>
  );
}
