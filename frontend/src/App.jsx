import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import AdminLayout from "./components/AdminLayout";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import FoodDetails from "./pages/FoodDetails";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Menu from "./pages/Menu";
import MyOrders from "./pages/MyOrders";
import OrderDetails from "./pages/OrderDetails";
import Profile from "./pages/Profile";
import Register from "./pages/Register";
import Categories from "./pages/admin/Categories";
import Customers from "./pages/admin/Customers";
import Dashboard from "./pages/admin/Dashboard";
import Foods from "./pages/admin/Foods";
import Orders from "./pages/admin/Orders";
import Payments from "./pages/admin/Payments";
import SalesReport from "./pages/admin/SalesReport";
import Tables from "./pages/admin/Tables";

function SiteLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
    </>
  );
}

function AdminHome() {
  const { user } = useAuth();
  return user.role === "admin" ? <Dashboard /> : <Navigate to="/admin/orders" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="menu" element={<Menu />} />
        <Route path="menu/:id" element={<FoodDetails />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />

        <Route element={<ProtectedRoute roles={["customer"]} />}>
          <Route path="cart" element={<Cart />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="orders" element={<MyOrders />} />
          <Route path="orders/:id" element={<OrderDetails />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        <Route
          path="admin"
          element={
            <ProtectedRoute roles={["admin", "staff"]}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminHome />} />
          <Route path="orders" element={<Orders />} />
          <Route path="payments" element={<Payments />} />
          <Route element={<ProtectedRoute roles={["admin"]} />}>
            <Route path="foods" element={<Foods />} />
            <Route path="categories" element={<Categories />} />
            <Route path="tables" element={<Tables />} />
            <Route path="customers" element={<Customers />} />
            <Route path="reports" element={<SalesReport />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
