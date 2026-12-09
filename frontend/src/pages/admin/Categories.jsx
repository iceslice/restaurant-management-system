import { useState } from "react";
import { api, errorMessage } from "../../api/client";
import { EmptyState, ErrorMessage, Loader } from "../../components/States";
import { useFetch } from "../../hooks/useFetch";

const EMPTY = { name: "", description: "" };

export default function Categories() {
  const { data, loading, error, reload } = useFetch(() => api.get("/categories/"), []);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setFormError("");
    try {
      if (editingId) await api.put(`/categories/${editingId}/`, form);
      else await api.post("/categories/", form);
      setForm(EMPTY);
      setEditingId(null);
      reload();
    } catch (err) {
      setFormError(errorMessage(err));
    }
  }

  async function remove(category) {
    if (!window.confirm(`Delete the category "${category.name}"?`)) return;
    try {
      await api.delete(`/categories/${category.id}/`);
      reload();
    } catch (err) {
      setFormError(errorMessage(err));
    }
  }

  return (
    <>
      <h1>Categories</h1>
      <form className="panel" onSubmit={submit}>
        <h2>{editingId ? "Edit category" : "Add a category"}</h2>
        <ErrorMessage message={formError} />
        <div className="form-grid">
          <div><label htmlFor="cname">Name</label>
            <input id="cname" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label htmlFor="cdesc">Description</label>
            <input id="cdesc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="actions">
            <button className="btn">{editingId ? "Save category" : "Add category"}</button>
            {editingId && <button type="button" className="btn btn-ghost"
              onClick={() => { setEditingId(null); setForm(EMPTY); }}>Cancel</button>}
          </div>
        </div>
      </form>

      {loading && <Loader />}
      <ErrorMessage message={error} onRetry={reload} />
      {data && data.length === 0 && <EmptyState>No categories yet. Add the first one above.</EmptyState>}
      {data && data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Description</th><th className="num">Food items</th><th /></tr></thead>
            <tbody>
              {data.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td><td>{c.description}</td><td className="num">{c.food_count}</td>
                  <td className="actions">
                    <button className="btn btn-sm btn-ghost" style={{ color: "var(--pine)" }}
                      onClick={() => { setEditingId(c.id); setForm({ name: c.name, description: c.description }); }}>Edit</button>
                    <button className="btn btn-sm btn-danger" onClick={() => remove(c)}>Delete</button>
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
