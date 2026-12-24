const mongoose = require("mongoose");
const orderService = require("../services/orderService");
const { isPlainObject } = require("../utils/requestValidation");

const createOrder = async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a JSON object."
      });
    }

    const { productId, quantity } = req.body;

    if (typeof productId !== "string" || !productId) {
      return res.status(400).json({
        success: false,
        message: productId === undefined ? "Product ID is required." : "Invalid product ID."
      });
    }

    if (!/^[a-f\d]{24}$/i.test(productId) || !mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID."
      });
    }

    const requestedQuantity = Object.hasOwn(req.body, "quantity") ? quantity : 1;
    if (
      (typeof requestedQuantity !== "number" &&
        !(typeof requestedQuantity === "string" && /^\d+$/.test(requestedQuantity))) ||
      !Number.isSafeInteger(Number(requestedQuantity)) ||
      Number(requestedQuantity) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Order quantity must be a positive safe whole number."
      });
    }

    const order = await orderService.createOrder({
      productId,
      quantity: Number(requestedQuantity),
      buyerId: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: "Order created successfully.",
      order
    });
  } catch (error) {
    next(error);
  }
};

const getOrders = async (req, res, next) => {
  try {
    const orders = await orderService.listOrders(req.user._id);

    return res.json({
      success: true,
      orders
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getOrders
};
