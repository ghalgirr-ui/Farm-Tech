const mongoose = require("mongoose");

const unicodeLength = (value) => Array.from(value || "").length;

const productSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      validate: {
        validator: (value) => unicodeLength(value) <= 100,
        message: "Title must be no more than 100 characters."
      }
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      validate: {
        validator: (value) => unicodeLength(value) <= 2000,
        message: "Description must be no more than 2000 characters."
      }
    },
    category: {
      type: String,
      required: true,
      enum: [
        "Seeds",
        "Fertilizers",
        "Pesticides",
        "Tools",
        "Machinery",
        "Equipment",
        "Crops",
        "Vegetables",
        "Fruits",
        "Grains",
        "Other"
      ]
    },
    type: {
      type: String,
      enum: ["SALE", "RENT", "BID"],
      default: "SALE"
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 1
    },
    unit: {
      type: String,
      required: true,
      trim: true,
      default: "kg",
      validate: {
        validator: (value) => unicodeLength(value) <= 50,
        message: "Unit must be no more than 50 characters."
      }
    },
    location: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value) => unicodeLength(value) <= 200,
        message: "Location must be no more than 200 characters."
      }
    },
    images: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: ["ACTIVE", "SOLD", "RENTED", "CLOSED"],
      default: "ACTIVE"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);
