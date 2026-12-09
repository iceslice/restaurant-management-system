import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, errorMessage } from "../api/client";
import FoodThumb from "../components/FoodThumb";
import { ErrorMessage, Loader } from "../components/States";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useFetch } from "../hooks/useFetch";
import { money } from "../utils/format";

export default function FoodDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { add } = useCart();
  const navigate = useNavigate();
  const { data: food, loading, error, reload } = useFetch(() => api.get(`/foods/${id}/`), [id]);
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState({ type: "", text: "" });

  async function handleAdd() {
    if (!user) return navigate("/login", { state: { from: `/menu/${id}` } });
    try {
      await add(food.id, quantity);
      setMessage({ type: "ok", text: `${quantity} x ${food.name} added to your cart.` });
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err) });
    }
  }

  if (loading) return <Loader />;
  if (error) return <div className="container page"><ErrorMessage message={error} onRetry={reload} />
    <Link to="/menu">Back to the menu</Link></div>;

  return (
    <div className="container page">
      <p><Link to="/menu">Back to the menu</Link></p>
      <div className="detail">
        <FoodThumb food={food} large />
        <div>
          <p className="muted">{food.category_name}</p>
          <h1>{food.name}</h1>
          <p>{food.description || "No description yet."}</p>
          <p className="price" style={{ fontSize: "1.6rem" }}>{money(food.price)}</p>
          {message.text && (
            <div className={`alert ${message.type === "ok" ? "alert-ok" : ""}`} role="status">
              {message.text} {message.type === "ok" && <Link to="/cart">View cart</Link>}
            </div>
          )}
          {(!user || user.role === "customer") && (
            <div className="toolbar">
              <div className="qty">
                <button aria-label="Decrease quantity" disabled={quantity <= 1}
                  onClick={() => setQuantity(quantity - 1)}>-</button>
                <strong>{quantity}</strong>
                <button aria-label="Increase quantity" onClick={() => setQuantity(quantity + 1)}>+</button>
              </div>
              <button className="btn" onClick={handleAdd}>{user ? "Add to cart" : "Log in to order"}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
