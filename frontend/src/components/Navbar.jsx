import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const isCustomer = user?.role === "customer";

  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <Link to="/" className="brand">
          Pine &amp; <span>Saffron</span>
        </Link>
        <nav aria-label="Main">
          <NavLink to="/menu">Menu</NavLink>
          {isCustomer && (
            <>
              <NavLink to="/orders">My orders</NavLink>
              <NavLink to="/cart">
                Cart{count > 0 && <span className="pill">{count}</span>}
              </NavLink>
              <NavLink to="/profile">Profile</NavLink>
            </>
          )}
          {user && !isCustomer && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="who">
          {user ? (
            <>
              <span>{user.first_name || user.username}</span>
              <button
                className="btn btn-sm btn-ghost"
                onClick={async () => {
                  await logout();
                  navigate("/");
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link className="btn btn-sm btn-ghost" to="/login">Log in</Link>
              <Link className="btn btn-sm btn-accent" to="/register">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
