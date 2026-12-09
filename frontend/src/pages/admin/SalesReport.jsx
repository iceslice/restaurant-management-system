import { useState } from "react";
import { api } from "../../api/client";
import { ErrorMessage, Loader } from "../../components/States";
import { useFetch } from "../../hooks/useFetch";
import { money } from "../../utils/format";

export default function SalesReport() {
  const [days, setDays] = useState(30);
  const { data, loading, error, reload } = useFetch(() => api.get("/reports/sales/", { params: { days } }), [days]);

  return (
    <>
      <h1>Sales report</h1>
      <div className="toolbar">
        <label htmlFor="days" className="muted" style={{ margin: 0 }}>Period</label>
        <select id="days" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </div>
      {loading && !data && <Loader />}
      <ErrorMessage message={error} onRetry={reload} />
      {data && (
        <>
          <div className="stats">
            <div className="stat"><b>{money(data.total_sales)}</b><span>Total sales</span></div>
            <div className="stat"><b>{data.completed_orders}</b><span>Completed orders</span></div>
            <div className="stat"><b>{money(data.average_order)}</b><span>Average order</span></div>
            <div className="stat"><b>{data.cancelled_orders}</b><span>Cancelled (not counted)</span></div>
          </div>

          <h2>Best sellers</h2>
          <div className="table-wrap" style={{ marginBottom: "1.5rem" }}>
            <table>
              <thead><tr><th>Item</th><th className="num">Sold</th><th className="num">Revenue</th></tr></thead>
              <tbody>
                {data.top_items.map((i) => (
                  <tr key={i.name}><td>{i.name}</td><td className="num">{i.quantity}</td><td className="num">{money(i.revenue)}</td></tr>
                ))}
                {data.top_items.length === 0 && <tr><td colSpan="3" className="muted">No completed orders in this period.</td></tr>}
              </tbody>
            </table>
          </div>

          <h2>Sales by day</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th className="num">Orders</th><th className="num">Sales</th><th style={{ width: "35%" }} /></tr></thead>
              <tbody>
                {[...data.daily].reverse().map((d) => {
                  const max = Math.max(...data.daily.map((x) => Number(x.total)), 1);
                  return (
                    <tr key={d.date}>
                      <td>{d.date}</td><td className="num">{d.orders}</td><td className="num">{money(d.total)}</td>
                      <td><div className="hbar" style={{ width: `${(Number(d.total) / max) * 100}%` }} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
