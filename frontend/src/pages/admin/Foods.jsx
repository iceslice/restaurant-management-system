import { useState } from "react";
import { api, errorMessage } from "../../api/client";
import FoodThumb from "../../components/FoodThumb";
import { EmptyState, ErrorMessage, Loader } from "../../components/States";
import StatusBadge from "../../components/StatusBadge";
import { useFetch } from "../../hooks/useFetch";
import { money } from "../../utils/format";

const EMPTY = { name: "", category: "", price: "", description: "", is_available: true, image: null };

export default function Foods() {
  const foods = useFetch(() => api.get("/foods/"), []);
  const categories = useFetch(() => api.get("/categories/"), []);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [error, setError] = useState("");

  const reset = () => { setForm(EMPTY); setEditingId(null); setFileKey((k) => k + 1); };

  async function submit(e) {
    e.preventDefault();
    setError("");
    const body = new FormData();
    body.append("name", form.name);
    body.append("category", form.category);
    body.append("price", form.price);
    body.append("description", form.description);
    body.append("is_available", form.is_available);
    if (form.image) body.append("image", form.image);
    try {
      if (editingId) await api.patch(`/foods/${editingId}/`, body);
      else await api.post("/foods/", body);
      reset();
      foods.reload();
      categories.reload();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function toggle(food) {
    try {
      await api.patch(`/foods/${food.id}/`, { is_available: !food.is_available });
      foods.reload();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function remove(food) {
    if (!window.confirm(`Delete "${food.name}"? Past orders keep their own copy of the name and price.`)) return;
    try {
      await api.delete(`/foods/${food.id}/`);
      foods.reload();
      categories.reload();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const edit = (food) => {
    setEditingId(food.id);
    setFileKey((k) => k + 1);
    setForm({ name: food.name, category: food.category, price: food.price, description: food.description,
      is_available: food.is_available, image: null });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <h1>Food items</h1>
      <form className="panel" onSubmit={submit}>
        <h2>{editingId ? "Edit food item" : "Add a food item"}</h2>
        <ErrorMessage message={error} />
        <div className="form-grid">
          <div><label htmlFor="fname">Name</label>
            <input id="fname" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label htmlFor="fcat">Category</label>
            <select id="fcat" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="">Choose a category</option>
              {(categories.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></div>
          <div><label htmlFor="fprice">Price</label>
            <input id="fprice" type="number" min="0.01" step="0.01" required value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
          <div><label htmlFor="fimg">Image {editingId && "(leave empty to keep the current one)"}</label>
            <input key={fileKey} id="fimg" type="file" accept="image/*"
              onChange={(e) => setForm({ ...form, image: e.target.files[0] || null })} /></div>
        </div>
        <div className="field" style={{ marginTop: "1rem" }}>
          <label htmlFor="fdesc">Description</label>
          <textarea id="fdesc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div className="check field">
          <input id="favail" type="checkbox" checked={form.is_available}
            onChange={(e) => setForm({ ...form, is_available: e.target.checked })} />
          <label htmlFor="favail" style={{ margin: 0 }}>Available to customers</label>
        </div>
        <div className="actions">
          <button className="btn">{editingId ? "Save food item" : "Add food item"}</button>
          {editingId && <button type="button" className="btn btn-ghost" style={{ color: "var(--pine)" }} onClick={reset}>Cancel</button>}
        </div>
      </form>

      {foods.loading && <Loader />}
      <ErrorMessage message={foods.error} onRetry={foods.reload} />
      {foods.data && foods.data.length === 0 && <EmptyState>No food items yet. Add the first one above.</EmptyState>}
      {foods.data && foods.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Item</th><th>Category</th><th className="num">Price</th><th>Availability</th><th /></tr></thead>
            <tbody>
              {foods.data.map((f) => (
                <tr key={f.id}>
                  <td style={{ display: "flex", gap: ".75rem", alignItems: "center" }}>
                    <div style={{ transform: "scale(.6)", transformOrigin: "left center", width: 52, height: 52 }}><FoodThumb food={f} /></div>
                    {f.name}
                  </td>
                  <td>{f.category_name}</td>
                  <td className="num">{money(f.price)}</td>
                  <td><StatusBadge status={f.is_available ? "available" : "cancelled"}
                    label={f.is_available ? "Available" : "Unavailable"} /></td>
                  <td className="actions">
                    <button className="btn btn-sm btn-ghost" style={{ color: "var(--pine)" }} onClick={() => toggle(f)}>
                      {f.is_available ? "Mark unavailable" : "Mark available"}
                    </button>
                    <button className="btn btn-sm btn-ghost" style={{ color: "var(--pine)" }} onClick={() => edit(f)}>Edit</button>
                    <button className="btn btn-sm btn-danger" onClick={() => remove(f)}>Delete</button>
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
