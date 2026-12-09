import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { errorMessage } from "../api/client";
import { ErrorMessage } from "../components/States";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    first_name: "", last_name: "", username: "", email: "", phone: "", password: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await register(form);
      navigate("/menu", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container page">
      <form className="panel auth-box" onSubmit={submit}>
        <h2>Create your account</h2>
        <ErrorMessage message={error} />
        <div className="form-grid">
          <div className="field"><label htmlFor="fn">First name</label>
            <input id="fn" required value={form.first_name} onChange={set("first_name")} /></div>
          <div className="field"><label htmlFor="ln">Last name</label>
            <input id="ln" value={form.last_name} onChange={set("last_name")} /></div>
        </div>
        <div className="field"><label htmlFor="un">Username</label>
          <input id="un" required value={form.username} onChange={set("username")} /></div>
        <div className="field"><label htmlFor="em">Email</label>
          <input id="em" type="email" required value={form.email} onChange={set("email")} /></div>
        <div className="field"><label htmlFor="ph">Phone</label>
          <input id="ph" value={form.phone} onChange={set("phone")} /></div>
        <div className="field"><label htmlFor="pw">Password</label>
          <input id="pw" type="password" required minLength={8} value={form.password} onChange={set("password")} />
          <small className="muted">At least 8 characters, not too common.</small></div>
        <button className="btn" disabled={busy}>{busy ? "Creating account..." : "Sign up"}</button>
        <p className="muted" style={{ marginTop: "1rem" }}>
          Already registered? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}
