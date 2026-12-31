const mongoose = require("mongoose");
const productService = require("../services/productService");
const { unicodeLength, validateRequestBody } = require("../utils/requestValidation");

const PRODUCT_TEXT_LIMITS = {
  title: 100,
  description: 2000,
  unit: 50,
  location: 200
};

const getMyListings = async (req, res, next) => {
  try {
    const result = await productService.listSellerProducts(req.user._id);

    return res.json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

const getProducts = async (req, res, next) => {
  try {
    const { category, type, search, location, page, limit } = req.query;
    const result = await productService.listProducts(
      { category, type, search, location },
      page,
      limit
    );

    return res.json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

const getProductById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID."
      });
    }

    const product = await productService.getProductById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found."
      });
    }

    return res.json({
      success: true,
      product
    });
  } catch (error) {
    next(error);
  }
};

const createProduct = async (req, res, next) => {
  try {
    if (!validateRequestBody(req, res)) {
      return;
    }

    const { title, description, category, type, price, quantity, unit, location, images } = req.body;

    if (!title || !description || !category || !price || !quantity || !unit || !location) {
      return res.status(400).json({
        success: false,
        message: "Please provide a title, description, category, price, quantity, unit and location."
      });
    }

    if (
      typeof title !== "string" ||
      typeof description !== "string" ||
      typeof category !== "string" ||
      (type !== undefined && typeof type !== "string") ||
      typeof unit !== "string" ||
      typeof location !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Product text fields must be strings."
      });
    }

    for (const [field, value] of Object.entries({
      title,
      description,
      unit,
      location
    })) {
      if (unicodeLength(value.trim()) > PRODUCT_TEXT_LIMITS[field]) {
        return res.status(400).json({
          success: false,
          message: `${field[0].toUpperCase()}${field.slice(1)} must be no more than ${PRODUCT_TEXT_LIMITS[field]} characters.`
        });
      }
    }

    if (
      (typeof price !== "number" && typeof price !== "string") ||
      (typeof quantity !== "number" && typeof quantity !== "string")
    ) {
      return res.status(400).json({
        success: false,
        message: "Price and quantity must be numeric values."
      });
    }

    const numericPrice = Number(price);
    const numericQuantity = Number(quantity);

    if (
      !Number.isFinite(numericPrice) ||
      !Number.isFinite(numericQuantity) ||
      numericPrice <= 0 ||
      !Number.isInteger(numericQuantity) ||
      numericQuantity <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Price must be greater than zero and quantity must be a positive whole number."
      });
    }

    const product = await productService.createProduct(
      {
        title: title.trim(),
        description: description.trim(),
        category,
        type: type || "SALE",
        price: numericPrice,
        quantity: numericQuantity,
        unit: unit.trim(),
        location: location.trim(),
        images
      },
      req.user._id
    );

    return res.status(201).json({
      success: true,
      message: "Product published successfully.",
      product
    });
  } catch (error) {
    next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    if (!validateRequestBody(req, res)) {
      return;
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID."
      });
    }

    const product = await productService.updateProduct(req.params.id, req.user._id, req.body);

    return res.json({
      success: true,
      message: "Product updated successfully.",
      product
    });
  } catch (error) {
    next(error);
  }
};

const updateProductStatus = async (req, res, next) => {
  try {
    if (!validateRequestBody(req, res)) {
      return;
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID."
      });
    }

    const product = await productService.updateProductStatus(
      req.params.id,
      req.user._id,
      req.body?.status
    );

    return res.json({
      success: true,
      message: "Listing availability updated.",
      product
    });
  } catch (error) {
    next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID."
      });
    }

    await productService.deleteProduct(req.params.id, req.user._id);

    return res.json({
      success: true,
      message: "Product deleted successfully."
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyListings,
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  updateProductStatus,
  deleteProduct
};
