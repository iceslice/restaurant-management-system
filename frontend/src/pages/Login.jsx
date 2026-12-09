import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { errorMessage } from "../api/client";
import { ErrorMessage } from "../components/States";
import { useAuth } from "../context/AuthContext";
import { homePathFor } from "../utils/format";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const user = await login(form.username, form.password);
      const from = location.state?.from;
      navigate(user.role === "customer" && from ? from : homePathFor(user), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container page">
      <form className="panel auth-box" onSubmit={submit}>
        <h2>Log in</h2>
        <ErrorMessage message={error} />
        <div className="field">
          <label htmlFor="username">Username</label>
          <input id="username" required autoFocus value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" required value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button className="btn" disabled={busy}>{busy ? "Logging in..." : "Log in"}</button>
        <p className="muted" style={{ marginTop: "1rem" }}>
          New here? <Link to="/register">Create an account</Link>
        </p>
      </form>
    </div>
  );
}
