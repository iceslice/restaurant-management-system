import { useState } from "react";
import { api, errorMessage } from "../../api/client";
import { EmptyState, ErrorMessage, Loader } from "../../components/States";
import StatusBadge from "../../components/StatusBadge";
import { useFetch } from "../../hooks/useFetch";

const EMPTY = { number: "", capacity: "", status: "available" };
const STATUSES = [
  ["available", "Available"],
  ["reserved", "Reserved"],
  ["occupied", "Occupied"],
];

export default function Tables() {
  const { data, loading, error, reload } = useFetch(() => api.get("/tables/"), []);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setFormError("");
    try {
      if (editingId) await api.put(`/tables/${editingId}/`, form);
      else await api.post("/tables/", form);
      setForm(EMPTY);
      setEditingId(null);
      reload();
    } catch (err) {
      setFormError(errorMessage(err));
    }
  }

  async function changeStatus(table, status) {
    try {
      await api.patch(`/tables/${table.id}/`, { status });
      reload();
    } catch (err) {
      setFormError(errorMessage(err));
    }
  }

  async function remove(table) {
    if (!window.confirm(`Delete table ${table.number}?`)) return;
    try {
      await api.delete(`/tables/${table.id}/`);
      reload();
    } catch (err) {
      setFormError(errorMessage(err));
    }
  }

  return (
    <>
      <h1>Tables</h1>
      <form className="panel" onSubmit={submit}>
        <h2>{editingId ? "Edit table" : "Add a table"}</h2>
        <ErrorMessage message={formError} />
        <div className="form-grid">
          <div><label htmlFor="tn">Table number</label>
            <input id="tn" type="number" min="1" required value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} /></div>
          <div><label htmlFor="tc">Seats</label>
            <input id="tc" type="number" min="1" required value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></div>
          <div><label htmlFor="ts">Status</label>
            <select id="ts" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select></div>
          <div className="actions">
            <button className="btn">{editingId ? "Save table" : "Add table"}</button>
            {editingId && <button type="button" className="btn btn-ghost" style={{ color: "var(--pine)" }}
              onClick={() => { setEditingId(null); setForm(EMPTY); }}>Cancel</button>}
          </div>
        </div>
      </form>

      {loading && <Loader />}
      <ErrorMessage message={error} onRetry={reload} />
      {data && data.length === 0 && <EmptyState>No tables yet. Add the first one above.</EmptyState>}
      {data && data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Table</th><th>Seats</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.map((t) => (
                <tr key={t.id}>
                  <td>Table {t.number}</td><td>{t.capacity}</td>
                  <td>
                    <StatusBadge status={t.status} label={t.status[0].toUpperCase() + t.status.slice(1)} />{" "}
                    <select aria-label={`Status of table ${t.number}`} style={{ width: "auto" }} value={t.status}
                      onChange={(e) => changeStatus(t, e.target.value)}>
                      {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </td>
                  <td className="actions">
                    <button className="btn btn-sm btn-ghost" style={{ color: "var(--pine)" }}
                      onClick={() => { setEditingId(t.id); setForm({ number: t.number, capacity: t.capacity, status: t.status }); }}>Edit</button>
                    <button className="btn btn-sm btn-danger" onClick={() => remove(t)}>Delete</button>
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
