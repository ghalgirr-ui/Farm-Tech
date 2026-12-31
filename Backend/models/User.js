const mongoose = require("mongoose");

const unicodeLength = (value) => Array.from(value || "").length;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      validate: {
        validator: (value) => unicodeLength(value) <= 100,
        message: "Name must be no more than 100 characters."
      }
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: (value) => unicodeLength(value) <= 254,
        message: "Email must be no more than 254 characters."
      }
    },
    phone: {
      type: String,
      trim: true,
      validate: {
        validator: (value) => unicodeLength(value) <= 32,
        message: "Phone must be no more than 32 characters."
      },
      default: ""
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false
    },
    role: {
      type: String,
      enum: ["FARMER", "CUSTOMER", "ADMIN"],
      default: "FARMER"
    },
    preferredLanguage: {
      type: String,
      enum: ["English", "Hindi", "Marathi"],
      default: "English"
    },
    location: {
      type: String,
      trim: true,
      validate: {
        validator: (value) => unicodeLength(value) <= 200,
        message: "Location must be no more than 200 characters."
      },
      default: ""
    },
    landSize: {
      type: String,
      trim: true,
      validate: {
        validator: (value) => unicodeLength(value) <= 50,
        message: "Land size must be no more than 50 characters."
      },
      default: ""
    },
    soilType: {
      type: String,
      trim: true,
      validate: {
        validator: (value) => unicodeLength(value) <= 100,
        message: "Soil type must be no more than 100 characters."
      },
      default: ""
    },
    waterAvailability: {
      type: String,
      trim: true,
      validate: {
        validator: (value) => unicodeLength(value) <= 100,
        message: "Water availability must be no more than 100 characters."
      },
      default: ""
    },
    currentCrop: {
      type: String,
      trim: true,
      validate: {
        validator: (value) => unicodeLength(value) <= 100,
        message: "Current crop must be no more than 100 characters."
      },
      default: ""
    }
  },
  { timestamps: true }
);

userSchema.methods.toSafeObject = function toSafeObject() {
  const userObject = this.toObject();
  delete userObject.password;
  return userObject;
};

module.exports = mongoose.model("User", userSchema);
