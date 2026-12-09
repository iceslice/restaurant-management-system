import { useState } from "react";
import { api, errorMessage } from "../../api/client";
import { EmptyState, ErrorMessage, Loader } from "../../components/States";
import { useFetch } from "../../hooks/useFetch";
import { money } from "../../utils/format";

export default function Customers() {
  const [search, setSearch] = useState("");
  const { data, loading, error, reload } = useFetch(
    () => api.get("/customers/", { params: { search: search || undefined } }),
    [search]
  );
  const [actionError, setActionError] = useState("");

  async function toggleActive(customer) {
    setActionError("");
    try {
      await api.patch(`/customers/${customer.id}/`, { is_active: !customer.is_active });
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  }

  return (
    <>
      <h1>Customers</h1>
      <div className="toolbar">
        <label htmlFor="csearch" className="muted" style={{ margin: 0 }}>Search</label>
        <input id="csearch" type="search" placeholder="Name, username or email" value={search}
          onChange={(e) => setSearch(e.target.value)} />
      </div>
      <ErrorMessage message={actionError} />
      {loading && <Loader />}
      <ErrorMessage message={error} onRetry={reload} />
      {data && data.length === 0 && <EmptyState>No customers found.</EmptyState>}
      {data && data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Contact</th><th className="num">Orders</th><th className="num">Spent</th><th>Account</th><th /></tr></thead>
            <tbody>
              {data.map((c) => (
                <tr key={c.id}>
                  <td>{c.first_name} {c.last_name}<div className="muted">@{c.username}</div></td>
                  <td>{c.email}<div className="muted">{c.phone}</div></td>
                  <td className="num">{c.order_count}</td>
                  <td className="num">{money(c.total_spent)}</td>
                  <td><span className={`badge ${c.is_active ? "badge-paid" : "badge-cancelled"}`}>{c.is_active ? "Active" : "Disabled"}</span></td>
                  <td>
                    <button className="btn btn-sm btn-ghost" style={{ color: "var(--pine)" }} onClick={() => toggleActive(c)}>
                      {c.is_active ? "Disable" : "Enable"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
