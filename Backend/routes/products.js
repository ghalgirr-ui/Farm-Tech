const express = require("express");
const { authenticate, authorize } = require("../middleware/auth");
const {
  getProducts,
  getProductById,
  getMyListings,
  createProduct,
  updateProduct,
  updateProductStatus,
  deleteProduct
} = require("../controllers/productController");

const router = express.Router();

router.get("/mine", authenticate, authorize("FARMER"), getMyListings);
router.get("/", getProducts);
router.get("/:id", getProductById);
router.post("/", authenticate, authorize("FARMER"), createProduct);
router.patch("/:id/status", authenticate, authorize("FARMER"), updateProductStatus);
router.put("/:id", authenticate, authorize("FARMER"), updateProduct);
router.delete("/:id", authenticate, authorize("FARMER"), deleteProduct);

module.exports = router;
