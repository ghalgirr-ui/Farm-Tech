import { Link } from "react-router-dom";
import ProductImage from "./ProductImage";

function ProductCard({ product }) {
  return (
    <article className="market-card">
      <ProductImage product={product} />
      <div className="market-info">
        <small>{product.category} {product.type && <> &middot; {product.type}</>}</small>
        <h2>{product.title}</h2>
        <strong>&#8377;{Number(product.price).toLocaleString("en-IN")}</strong>
        <p className="market-summary">{product.description}</p>
        <div className="market-bottom">
          <span>{product.location || "Local market"}</span>
          <Link to={`/marketplace/${product._id}`} aria-label={`View details for ${product.title}`}>
            View Details &rarr;
          </Link>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
