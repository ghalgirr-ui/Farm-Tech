import { useEffect, useState } from "react";
import ProductCard from "../components/common/ProductCard";
import Input from "../components/common/Input";
import { PRODUCT_CATEGORIES } from "../constants/productOptions";
import { fetchProducts } from "../services/productService";

const icons = {
  Seeds: "M12 21v-7C5 14 3 10 3 6c6 0 9 3 9 8 0-8 4-11 10-11 0 6-3 10-10 10",
  Fertilizers: "M9 7 7 3h10l-2 4m-6 0h6c6 5 8 14 2 14H7C1 21 3 12 9 7Zm3 10v-4m-2 2h4",
  Pesticides: "M9 8h6l3 5v8H6v-8Zm3 0V4H8m4 0h5m3-1h1m-1 3h1M6 15h12",
  Tools: "M14 6a5 5 0 0 0 0 5L3 19l3 3 9-10a5 5 0 0 0 7-6l-4 3-3-3 3-4Z",
  Machinery: "M3 18h18v-6l-6-2-2-6H6v8H3Zm4-6h8M3 21h18M9 5v6",
  Equipment: "M2 16a5 5 0 1 0 10 0 5 5 0 0 0-10 0m14 2a3 3 0 1 0 6 0 3 3 0 0 0-6 0M6 11V4h7l2 7h5v4m-8 2h4M4 4h10m3 7V6",
  Crops: "M12 21V6m0 6L5 5m7 13-9-8m9 2 7-7m-7 13 9-8M2 21h20",
  Vegetables: "M4 21 9 9a4 4 0 0 1 6 6Zm11-12 5-5m-5 5V3m0 6h6M8 13l2 2",
  Fruits: "M12 8C1 2 1 20 9 21l3-1 3 1c8-1 8-19-3-13Zm0 0L9 3m3 4q1-5 6-5-1 5-6 5",
  Grains: "M12 22V8m0 0Q8 5 12 2q4 3 0 6Zm0 6Q6 14 5 8q6 0 7 6 6 0 7-6-6 0-7 6Zm0 6q-6 0-7-5m7 5q6 0 7-5",
  Other: "M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z"
};

function MarketIcon({ path }) {
  return (
    <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

function MarketplacePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  useEffect(() => {
    let cancelled = false;

    const loadProducts = async () => {
      try {
        setLoading(true);
        setError("");
        const data = await fetchProducts({ search, category });
        if (!cancelled) {
          setProducts(data.products);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError.message || "Something went wrong. Please try again.");
          setProducts([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadProducts();
    return () => {
      cancelled = true;
    };
  }, [category, search]);

  return (
    <section className="market-page" aria-labelledby="market-title">
      <p className="farm-kicker">
        <img src={`${import.meta.env.BASE_URL}assets/farm-tech-logo.svg`} alt="" width="24" height="24" />
        Marketplace
      </p>
      <h1 id="market-title">Farm Essentials</h1>
      <p>Browse farm supplies, equipment and fresh produce from sellers.</p>
      <div className="market-filters" role="search">
        <div className="market-search">
          <MarketIcon path="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-2 6 6 6" />
          <Input id="search-products" type="search" placeholder="Search products..."
            aria-label="Search products" value={search}
            onChange={(event) => setSearch(event.target.value)} />
        </div>
        <select className="select-field" aria-label="Filter by category"
          value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="All">All categories</option>
          {PRODUCT_CATEGORIES.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </div>
      <div className="market-categories" role="group" aria-label="Product categories">
        {PRODUCT_CATEGORIES.map((item) => (
          <button key={item} type="button" aria-pressed={category === item}
            onClick={() => setCategory(category === item ? "All" : item)}>
            <MarketIcon path={icons[item]} />
            {item}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading-box">Loading marketplace...</div>
      ) : error ? (
        <div className="error-box">{error}</div>
      ) : products.length === 0 ? (
        <div className="empty-state">No products found.</div>
      ) : (
        <div className="market-grid">
          {products.map((product) => <ProductCard key={product._id} product={product} />)}
        </div>
      )}
    </section>
  );
}

export default MarketplacePage;
