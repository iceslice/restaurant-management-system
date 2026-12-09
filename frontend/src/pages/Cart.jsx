import { useState } from "react";
import { Link } from "react-router-dom";
import { errorMessage } from "../api/client";
import { EmptyState, ErrorMessage, Loader } from "../components/States";
import { useCart } from "../context/CartContext";
import { money } from "../utils/format";

export default function Cart() {
  const { cart, setQuantity, remove } = useCart();
  const [error, setError] = useState("");

  const act = async (fn) => {
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (!cart) return <Loader label="Loading your cart..." />;

  return (
    <div className="container page">
      <h1>Your cart</h1>
      <ErrorMessage message={error} />
      {cart.items.length === 0 ? (
        <EmptyState>
          Your cart is empty. <Link to="/menu">Pick something from the menu</Link>.
        </EmptyState>
      ) : (
        <div className="two-col">
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Item</th><th>Quantity</th><th className="num">Price</th><th /></tr>
              </thead>
              <tbody>
                {cart.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      {item.food_detail.name}
                      {!item.food_detail.is_available && (
                        <div className="badge badge-cancelled">No longer available</div>
                      )}
                      <div className="muted">{money(item.food_detail.price)} each</div>
                    </td>
                    <td>
                      <div className="qty">
                        <button aria-label="Decrease quantity" disabled={item.quantity <= 1}
                          onClick={() => act(() => setQuantity(item.id, item.quantity - 1))}>-</button>
                        <strong>{item.quantity}</strong>
                        <button aria-label="Increase quantity"
                          onClick={() => act(() => setQuantity(item.id, item.quantity + 1))}>+</button>
                      </div>
                    </td>
                    <td className="num">{money(item.line_total)}</td>
                    <td><button className="btn btn-sm btn-ghost" onClick={() => act(() => remove(item.id))}>Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="summary">
            <div><span>Subtotal</span><span>{money(cart.subtotal)}</span></div>
            <div><span>Tax</span><span>{money(cart.tax)}</span></div>
            <div className="grand"><span>Total</span><span>{money(cart.total)}</span></div>
            <Link className="btn btn-accent" style={{ width: "100%", textAlign: "center", marginTop: "1rem" }}
              to="/checkout">Go to checkout</Link>
          </div>
        </div>
      )}
    </div>
  );
}
