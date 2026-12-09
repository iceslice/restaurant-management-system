import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const LINKS = [
  { to: "/admin", label: "Dashboard", end: true, roles: ["admin"] },
  { to: "/admin/orders", label: "Orders", roles: ["admin", "staff"] },
  { to: "/admin/foods", label: "Food items", roles: ["admin"] },
  { to: "/admin/categories", label: "Categories", roles: ["admin"] },
  { to: "/admin/tables", label: "Tables", roles: ["admin"] },
  { to: "/admin/customers", label: "Customers", roles: ["admin"] },
  { to: "/admin/payments", label: "Payments", roles: ["admin", "staff"] },
  { to: "/admin/reports", label: "Sales report", roles: ["admin"] },
];

export default function AdminLayout() {
  const { user } = useAuth();
  return (
    <div className="admin-shell">
      <nav className="sidebar" aria-label="Admin">
        {LINKS.filter((l) => l.roles.includes(user.role)).map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end}>
            {l.label}
          </NavLink>
        ))}
      </nav>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
