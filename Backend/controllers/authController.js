const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { generateToken } = require("../utils/token");
const { unicodeLength, validateRequestBody } = require("../utils/requestValidation");

const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const PROFILE_TEXT_LIMITS = {
  phone: 32,
  location: 200,
  landSize: 50,
  soilType: 100,
  waterAvailability: 100,
  currentCrop: 100
};
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const findUserByEmail = (email) =>
  User.findOne({ email: new RegExp(`^${escapeRegex(email)}$`, "i") });

const formatUser = (user) => {
  if (!user) return null;

  const userObject = user.toObject ? user.toObject() : { ...user };
  delete userObject.password;
  return userObject;
};

const registerUser = async (req, res, next) => {
  try {
    if (!validateRequestBody(req, res)) {
      return;
    }

    const { name, email, phone, password, preferredLanguage, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required."
      });
    }

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      (phone !== undefined && typeof phone !== "string") ||
      (preferredLanguage !== undefined && typeof preferredLanguage !== "string") ||
      (role !== undefined && typeof role !== "string")
    ) {
      return res.status(400).json({
        success: false,
        message: "Registration fields must use valid text values."
      });
    }

    if (phone !== undefined && unicodeLength(phone.trim()) > PROFILE_TEXT_LIMITS.phone) {
      return res.status(400).json({
        success: false,
        message: `Phone must be no more than ${PROFILE_TEXT_LIMITS.phone} characters.`
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long."
      });
    }

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (unicodeLength(normalizedName) < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must be at least 2 characters long."
      });
    }

    if (unicodeLength(normalizedName) > MAX_NAME_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Name must be no more than ${MAX_NAME_LENGTH} characters.`
      });
    }

    if (unicodeLength(normalizedEmail) > MAX_EMAIL_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Email must be no more than ${MAX_EMAIL_LENGTH} characters.`
      });
    }

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address."
      });
    }

    const assignedRole = role || "FARMER";
    if (!["FARMER", "CUSTOMER"].includes(assignedRole)) {
      return res.status(400).json({
        success: false,
        message: "Please choose a valid account type."
      });
    }

    const existingUser = await findUserByEmail(normalizedEmail);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      phone: phone ? phone.trim() : "",
      password: hashedPassword,
      role: assignedRole,
      preferredLanguage: preferredLanguage || "English"
    });

    const safeUser = formatUser(newUser);
    const token = generateToken({ id: newUser._id, role: newUser.role });

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      token,
      user: safeUser
    });
  } catch (error) {
    next(error);
  }
};

const loginUser = async (req, res, next) => {
  try {
    if (!validateRequestBody(req, res)) {
      return;
    }

    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({
        success: false,
        message: "Email and password must be strings."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (unicodeLength(normalizedEmail) > MAX_EMAIL_LENGTH || !isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address."
      });
    }

    const user = await findUserByEmail(normalizedEmail).select("+password");
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const token = generateToken({ id: user._id, role: user.role });

    return res.json({
      success: true,
      message: "Login successful.",
      token,
      user: formatUser(user)
    });
  } catch (error) {
    next(error);
  }
};

const getCurrentUser = async (req, res) => {
  return res.json({
    success: true,
    user: formatUser(req.user)
  });
};

const updateProfile = async (req, res, next) => {
  try {
    if (!validateRequestBody(req, res)) {
      return;
    }

    const allowedFields = [
      "name",
      "phone",
      "location",
      "preferredLanguage",
      "landSize",
      "soilType",
      "waterAvailability",
      "currentCrop"
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.values(updates).some((value) => typeof value !== "string")) {
      return res.status(400).json({
        success: false,
        message: "Profile fields must be strings."
      });
    }

    const changedUpdates = {};
    for (const [field, value] of Object.entries(updates)) {
      const trimmedValue =
        field === "preferredLanguage" ? value : value.trim();
      const existingValue =
        field === "preferredLanguage"
          ? (req.user[field] || "")
          : (req.user[field] || "").trim();

      if (trimmedValue === existingValue) {
        continue;
      }

      if (field === "name") {
        if (unicodeLength(trimmedValue) < 2) {
          return res.status(400).json({
            success: false,
            message: "Name is required and must be at least 2 characters long."
          });
        }
        if (unicodeLength(trimmedValue) > MAX_NAME_LENGTH) {
          return res.status(400).json({
            success: false,
            message: `Name must be no more than ${MAX_NAME_LENGTH} characters.`
          });
        }
      } else if (PROFILE_TEXT_LIMITS[field] !== undefined &&
                 unicodeLength(trimmedValue) > PROFILE_TEXT_LIMITS[field]) {
        return res.status(400).json({
          success: false,
          message: `${field} must be no more than ${PROFILE_TEXT_LIMITS[field]} characters.`
        });
      }

      changedUpdates[field] = trimmedValue;
    }

    const updatedUser = Object.keys(changedUpdates).length === 0
      ? req.user
      : await User.findByIdAndUpdate(
          req.user._id,
          { $set: changedUpdates },
          { new: true, runValidators: true }
        );

    return res.json({
      success: true,
      message: "Profile updated successfully.",
      user: formatUser(updatedUser)
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
  updateProfile
};
