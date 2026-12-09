import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, errorMessage } from "../api/client";
import FoodThumb from "../components/FoodThumb";
import { EmptyState, ErrorMessage, Loader } from "../components/States";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useFetch } from "../hooks/useFetch";
import { money } from "../utils/format";

export default function Menu() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "";
  const search = params.get("search") || "";
  const { user } = useAuth();
  const { add } = useCart();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState(null);
  const [addedId, setAddedId] = useState(null);
  const [cartError, setCartError] = useState("");

  const categories = useFetch(() => api.get("/categories/"), []);
  const foods = useFetch(
    () => api.get("/foods/", { params: { category: category || undefined, search: search || undefined } }),
    [category, search]
  );

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  };

  async function handleAdd(food) {
    if (!user) return navigate("/login", { state: { from: "/menu" } });
    setBusyId(food.id);
    setCartError("");
    try {
      await add(food.id, 1);
      setAddedId(food.id);
      setTimeout(() => setAddedId(null), 1500);
    } catch (err) {
      setCartError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="container page">
      <h1>Menu</h1>
      <div className="menu-layout">
        <aside className="rail" aria-label="Categories">
          <button className={!category ? "active" : ""} onClick={() => setParam("category", "")}>
            All items
          </button>
          {(categories.data || []).map((c) => (
            <button key={c.id} className={String(c.id) === category ? "active" : ""}
              onClick={() => setParam("category", String(c.id))}>
              {c.name}
            </button>
          ))}
        </aside>

        <section>
          <div className="field">
            <label htmlFor="search">Search the menu</label>
            <input id="search" type="search" value={search} placeholder="Pizza, lemonade..."
              onChange={(e) => setParam("search", e.target.value)} />
          </div>
          <ErrorMessage message={cartError} />
          {foods.loading && <Loader label="Loading menu..." />}
          <ErrorMessage message={foods.error} onRetry={foods.reload} />
          {!foods.loading && !foods.error && foods.data.length === 0 && (
            <EmptyState>Nothing matches. Try another category or search.</EmptyState>
          )}
          {(foods.data || []).map((food) => (
            <article className="menu-row" key={food.id}>
              <FoodThumb food={food} />
              <div>
                <h3><Link to={`/menu/${food.id}`}>{food.name}</Link></h3>
                <p className="muted" style={{ margin: 0 }}>{food.description}</p>
                <span className="price">{money(food.price)}</span>
              </div>
              {(!user || user.role === "customer") && (
                <button className="btn btn-sm" disabled={busyId === food.id} onClick={() => handleAdd(food)}>
                  {addedId === food.id ? "Added" : user ? "Add to cart" : "Log in to order"}
                </button>
              )}
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
