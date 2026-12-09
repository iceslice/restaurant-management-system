import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useFetch } from "../hooks/useFetch";

export default function Home() {
  const { data: categories } = useFetch(() => api.get("/categories/"), []);

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Hungry? Order in a few taps.</h1>
          <p>
            Browse the menu, choose a table or takeaway, and follow your order from the kitchen to
            your table.
          </p>
          <Link className="btn btn-accent" to="/menu">View the menu</Link>
        </div>
      </section>
      <section className="container page">
        <h2>Browse by category</h2>
        <div className="chips">
          {(categories || []).map((c) => (
            <Link key={c.id} className="chip" to={`/menu?category=${c.id}`}>
              {c.name}
            </Link>
          ))}
          {categories?.length === 0 && <span className="muted">The menu is being prepared.</span>}
        </div>
      </section>
    </>
  );
}
