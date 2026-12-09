import { useState } from "react";
import { api, errorMessage } from "../api/client";
import { ErrorMessage } from "../components/States";
import { useAuth } from "../context/AuthContext";

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    first_name: user.first_name, last_name: user.last_name, email: user.email,
    phone: user.phone, address: user.address,
  });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const set = (key) => (e) => { setSaved(false); setForm({ ...form, [key]: e.target.value }); };

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await api.patch("/profile/", form);
      updateUser(res.data);
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="container page">
      <form className="panel auth-box" onSubmit={submit}>
        <h2>Your profile</h2>
        <p className="muted">Username: {user.username}</p>
        <ErrorMessage message={error} />
        {saved && <div className="alert alert-ok" role="status">Profile saved.</div>}
        <div className="form-grid">
          <div className="field"><label htmlFor="fn">First name</label>
            <input id="fn" required value={form.first_name} onChange={set("first_name")} /></div>
          <div className="field"><label htmlFor="ln">Last name</label>
            <input id="ln" value={form.last_name} onChange={set("last_name")} /></div>
        </div>
        <div className="field"><label htmlFor="em">Email</label>
          <input id="em" type="email" required value={form.email} onChange={set("email")} /></div>
        <div className="field"><label htmlFor="ph">Phone</label>
          <input id="ph" value={form.phone} onChange={set("phone")} /></div>
        <div className="field"><label htmlFor="ad">Address</label>
          <textarea id="ad" value={form.address} onChange={set("address")} /></div>
        <button className="btn">Save changes</button>
      </form>
    </div>
  );
}
