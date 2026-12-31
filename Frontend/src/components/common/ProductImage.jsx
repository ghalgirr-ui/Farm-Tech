import { useEffect, useState } from "react";

function ProductImage({
  product,
  imageClassName = "product-image",
  frameClassName = ""
}) {
  const imageUrl = product.images?.[0];
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [imageUrl]);

  const frameClass = `product-image-frame ${frameClassName}`.trim();

  if (!imageUrl || imageFailed) {
    const fallbackMessage = imageFailed
      ? "Seller photo could not be loaded"
      : "Seller has not provided an image";

    return (
      <div className={frameClass}>
        <div
          className={`product-image-placeholder ${imageClassName}`}
          role="img"
          aria-label={`${fallbackMessage} for ${product.title}`}
        >
          <span>Product photo unavailable</span>
          <small>{fallbackMessage}</small>
        </div>
      </div>
    );
  }

  return (
    <div className={frameClass}>
      <img
        src={imageUrl}
        alt={product.title}
        className={imageClassName}
        onError={() => setImageFailed(true)}
      />
    </div>
  );
}

export default ProductImage;
