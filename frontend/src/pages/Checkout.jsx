import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorMessage } from "../api/client";
import { ErrorMessage, Loader } from "../components/States";
import { useCart } from "../context/CartContext";
import { useFetch } from "../hooks/useFetch";
import { PAYMENT_METHODS, money } from "../utils/format";

export default function Checkout() {
  const { cart, refresh } = useCart();
  const navigate = useNavigate();
  const tables = useFetch(() => api.get("/tables/"), []);
  const [table, setTable] = useState("");
  const [notes, setNotes] = useState("");
  const [method, setMethod] = useState("cash");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!cart) return <Loader />;
  if (cart.items.length === 0) {
    return <div className="container page"><p>Your cart is empty. <Link to="/menu">Go to the menu</Link>.</p></div>;
  }

  async function placeOrder(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      // Only the choices are sent. The backend rebuilds items and prices from the saved cart.
      const res = await api.post("/orders/", { table: table || null, notes, payment_method: method });
      await refresh();
      navigate(`/orders/${res.data.id}`, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="container page">
      <h1>Checkout</h1>
      <form className="two-col" onSubmit={placeOrder}>
        <div className="panel">
          <ErrorMessage message={error} />
          <div className="field">
            <label htmlFor="table">Where are you sitting?</label>
            <select id="table" value={table} onChange={(e) => setTable(e.target.value)}>
              <option value="">Takeaway (no table)</option>
              {(tables.data || []).map((t) => (
                <option key={t.id} value={t.id}>Table {t.number} (seats {t.capacity})</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="notes">Note for the kitchen</label>
            <textarea id="notes" maxLength={255} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <fieldset style={{ border: 0, padding: 0 }}>
            <legend style={{ fontWeight: 600, marginBottom: ".25rem" }}>Payment method</legend>
            <div className="radio-row">
              {PAYMENT_METHODS.map((m) => (
                <label key={m.value}>
                  <input type="radio" name="method" value={m.value} checked={method === m.value}
                    onChange={() => setMethod(m.value)} />
                  {m.label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="summary">
          {cart.items.map((i) => (
            <div key={i.id}><span>{i.quantity} x {i.food_detail.name}</span><span>{money(i.line_total)}</span></div>
          ))}
          <div className="grand"><span>Total</span><span>{money(cart.total)}</span></div>
          <p className="muted" style={{ marginTop: ".5rem" }}>Includes {money(cart.tax)} tax.</p>
          <button className="btn btn-accent" style={{ width: "100%" }} disabled={busy}>
            {busy ? "Placing order..." : "Place order"}
          </button>
        </div>
      </form>
    </div>
  );
}
