import { useState } from "react";
import { PRODUCT_CATEGORIES } from "../../constants/productOptions";

const MAX_IMAGE_COUNT = 3;
const MAX_IMAGE_SIZE_BYTES = 200 * 1024;
const MAX_TOTAL_IMAGE_SIZE_BYTES = 600 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const PRODUCT_TEXT_LIMITS = {
  title: 100,
  description: 2000,
  unit: 50,
  location: 200
};

function ProductForm({
  initialValues,
  submitLabel,
  isSubmitting,
  onSubmit,
  error,
  allowZeroQuantity = false
}) {
  const [form, setForm] = useState(initialValues);
  const [imageError, setImageError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [newImageBytes, setNewImageBytes] = useState(0);
  const [isReadingImages, setIsReadingImages] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function handleImageUpload(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    setImageError("");
    if (!files.length) {
      return;
    }

    if (isReadingImages) {
      setImageError("Wait for the selected images to finish loading.");
      return;
    }

    if (files.some((file) => !ALLOWED_IMAGE_TYPES.has(file.type))) {
      setImageError("Choose JPEG, PNG or WebP image files only.");
      return;
    }

    if (files.some((file) => file.size > MAX_IMAGE_SIZE_BYTES)) {
      setImageError("Each image must be no larger than 200 KB.");
      return;
    }

    if (form.images.length + files.length > MAX_IMAGE_COUNT) {
      setImageError("A listing can include no more than 3 images.");
      return;
    }

    const selectedBytes = files.reduce((total, file) => total + file.size, 0);
    if (newImageBytes + selectedBytes > MAX_TOTAL_IMAGE_SIZE_BYTES) {
      setImageError("Combined selected image size must not exceed 600 KB.");
      return;
    }

    setIsReadingImages(true);
    const readers = files.map(
      (file) =>
        new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") {
              resolve(reader.result);
            } else {
              reject(new Error("Image could not be read."));
            }
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        })
    );

    Promise.all(readers)
      .then((images) => {
        setForm((current) => ({ ...current, images: [...current.images, ...images] }));
        setNewImageBytes((current) => current + selectedBytes);
      })
      .catch(() => {
        setImageError("Some selected images could not be added.");
      })
      .finally(() => {
        setIsReadingImages(false);
      });
  }

  function handleSubmit(event) {
    event.preventDefault();

    setFieldError("");
    for (const [field, limit] of Object.entries(PRODUCT_TEXT_LIMITS)) {
      if (Array.from(form[field] || "").length > limit) {
        const label = field[0].toUpperCase() + field.slice(1);
        setFieldError(`${label} must be no more than ${limit} characters.`);
        return;
      }
    }

    const payload = {
      ...form,
      price: Number(form.price),
      quantity: Number(form.quantity)
    };

    onSubmit(payload);
  }

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <div className="form-grid">
        <label>
          <span>Title</span>
          <input name="title" value={form.title} onChange={handleChange} minLength="2" maxLength="100" required />
        </label>

        <label>
          <span>Category</span>
          <select name="category" value={form.category} onChange={handleChange} required>
            {PRODUCT_CATEGORIES.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </label>

        <label>
          <span>Listing type</span>
          <select name="type" value={form.type} onChange={handleChange} required>
            <option value="SALE">SALE</option>
            <option value="RENT">RENT</option>
            <option value="BID">BID</option>
          </select>
        </label>

        <label>
          <span>Price</span>
          <input
            name="price"
            type="number"
            min="0.01"
            step="0.01"
            value={form.price}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          <span>Quantity</span>
          <input
            name="quantity"
            type="number"
            min={allowZeroQuantity ? "0" : "1"}
            step="1"
            value={form.quantity}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          <span>Unit</span>
          <input name="unit" value={form.unit} onChange={handleChange} maxLength="50" required />
        </label>

        <label className="full-width">
          <span>Location</span>
          <input name="location" value={form.location} onChange={handleChange} maxLength="200" required />
        </label>

        <label className="full-width">
          <span>Description</span>
          <textarea
            name="description"
            rows="5"
            value={form.description}
            onChange={handleChange}
            minLength="10"
            maxLength="2000"
            required
          />
        </label>

        <label className="full-width">
          <span>Add images</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleImageUpload}
            disabled={isReadingImages}
          />
        </label>
      </div>

      {form.images.length > 0 && (
        <div className="image-preview-grid">
          {form.images.map((image, index) => (
            <img
              key={`${image}-${index}`}
              src={image}
              alt={`Listing preview ${index + 1}`}
              className="image-preview"
            />
          ))}
        </div>
      )}

      {imageError && <div className="status-banner error" role="alert">{imageError}</div>}
      {fieldError && <div className="status-banner error" role="alert">{fieldError}</div>}
      {error && <div className="status-banner error" role="alert">{error}</div>}

      <button
        type="submit"
        className="primary-button submit-button"
        disabled={isSubmitting || isReadingImages}
      >
        {isSubmitting ? "Saving..." : isReadingImages ? "Loading images..." : submitLabel}
      </button>
    </form>
  );
}

export default ProductForm;
