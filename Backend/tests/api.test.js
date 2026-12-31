const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { errorHandler } = require("../middleware/errorHandler");
const { createClientError } = require("../utils/clientError");
const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");
const {
  apiRequest,
  rawRequest,
  createListing,
  expiredToken,
  registerUser,
  rememberOrder,
  startTestServer,
  stopTestServer
} = require("./helpers");

before(async () => {
  await startTestServer();
});

after(async () => {
  await stopTestServer();
});

test("registration, login, duplicate emails, and safe user responses", async () => {
  const user = await registerUser({ name: "Authentication Test" });
  assert.equal(typeof user.token, "string");
  assert.equal(user.user.name, "Authentication Test");
  assert.equal(Object.hasOwn(user.user, "password"), false);

  const duplicate = await apiRequest("/auth/register", {
    method: "POST",
    body: {
      name: "Duplicate Test",
      email: user.email.toUpperCase(),
      password: "FarmTech-Test-Password-2026"
    }
  });
  assert.equal(duplicate.status, 409);

  const login = await apiRequest("/auth/login", {
    method: "POST",
    body: { email: user.email, password: "FarmTech-Test-Password-2026" }
  });
  assert.equal(login.status, 200);
  assert.equal(Object.hasOwn(login.data.user, "password"), false);

  const invalidCredentials = await apiRequest("/auth/login", {
    method: "POST",
    body: { email: user.email, password: "incorrect-password" }
  });
  assert.equal(invalidCredentials.status, 401);

  const missingFields = await apiRequest("/auth/register", {
    method: "POST",
    body: { email: `incomplete-${Date.now()}@example.invalid` }
  });
  assert.equal(missingFields.status, 400);
});

test("registration normalizes email and enforces email and trimmed-name limits", async () => {
  const mixedCaseEmail = `  FARMTECH-NORMALIZED-${Date.now()}@Example.Invalid  `;
  const user = await registerUser({
    name: "  Normalized Account Name  ",
    email: mixedCaseEmail
  });
  assert.equal(user.user.name, "Normalized Account Name");
  assert.equal(user.email, mixedCaseEmail.trim().toLowerCase());

  const normalizedLogin = await apiRequest("/auth/login", {
    method: "POST",
    body: {
      email: ` ${user.email.toUpperCase()} `,
      password: "FarmTech-Test-Password-2026"
    }
  });
  assert.equal(normalizedLogin.status, 200);

  const duplicate = await apiRequest("/auth/register", {
    method: "POST",
    body: {
      name: "Duplicate Normalized Account",
      email: ` ${user.email.toUpperCase()} `,
      password: "FarmTech-Test-Password-2026"
    }
  });
  assert.equal(duplicate.status, 409);

  const oversizedEmail = await apiRequest("/auth/register", {
    method: "POST",
    body: {
      name: "Email Length Test",
      email: `${"a".repeat(243)}@example.com`,
      password: "FarmTech-Test-Password-2026"
    }
  });
  assert.equal(oversizedEmail.status, 400);
  assert.equal(Object.hasOwn(oversizedEmail.data, "token"), false);

  const oversizedName = await apiRequest("/auth/register", {
    method: "POST",
    body: {
      name: `${"N".repeat(101)}`,
      email: `name-length-${Date.now()}@example.invalid`,
      password: "FarmTech-Test-Password-2026"
    }
  });
  assert.equal(oversizedName.status, 400);
  assert.equal(Object.hasOwn(oversizedName.data, "token"), false);

  const invalidRegistrations = [
    { name: "Invalid Email Type", email: 123, password: "FarmTech-Test-Password-2026" },
    { name: "Invalid Password Type", email: "typed@example.invalid", password: 123 }
  ];
  for (const body of invalidRegistrations) {
    const response = await apiRequest("/auth/register", { method: "POST", body });
    assert.equal(response.status, 400);
    assert.equal(Object.hasOwn(response.data, "token"), false);
  }
});

test("legacy mixed-case email accounts can log in and cannot be registered again", async () => {
  const registeredEmail = `legacy.user+tag-${Date.now()}@example.invalid`;
  const user = await registerUser({
    name: "Legacy Mixed Case",
    email: registeredEmail
  });
  const userRecord = await User.findById(user.user._id);
  const legacyEmail = registeredEmail
    .replace("legacy", "Legacy")
    .replace("user", "User")
    .replace("example", "Example");

  await User.collection.updateOne(
    { _id: userRecord._id },
    { $set: { email: legacyEmail } }
  );

  try {
    const login = await apiRequest("/auth/login", {
      method: "POST",
      body: {
        email: ` ${registeredEmail.toUpperCase()} `,
        password: "FarmTech-Test-Password-2026"
      }
    });
    assert.equal(login.status, 200);
    assert.equal(login.data.user._id, user.user._id);

    const duplicate = await apiRequest("/auth/register", {
      method: "POST",
      body: {
        name: "Duplicate Legacy Account",
        email: ` ${registeredEmail.toUpperCase()} `,
        password: "FarmTech-Test-Password-2026"
      }
    });
    assert.equal(duplicate.status, 409);

    assert.equal(
      await User.countDocuments({ email: new RegExp(`^${registeredEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") }),
      1
    );
  } finally {
    await User.collection.updateOne(
      { _id: userRecord._id },
      { $set: { email: registeredEmail.trim().toLowerCase() } }
    );
  }
});

test("long-password login behavior remains compatible and oversized login bodies are rejected safely", async () => {
  const bcryptCompatiblePassword = `${"p".repeat(72)}registered-suffix`;
  const user = await registerUser({
    name: "Long Password Compatibility",
    password: bcryptCompatiblePassword
  });

  const fullPasswordLogin = await apiRequest("/auth/login", {
    method: "POST",
    body: { email: user.email, password: bcryptCompatiblePassword }
  });
  assert.equal(fullPasswordLogin.status, 200);

  const equivalentBcryptPrefixLogin = await apiRequest("/auth/login", {
    method: "POST",
    body: { email: user.email, password: "p".repeat(72) }
  });
  assert.equal(equivalentBcryptPrefixLogin.status, 200);

  for (const body of [
    { email: 123, password: "FarmTech-Test-Password-2026" },
    { email: user.email, password: {} },
    { email: user.email, password: 123 }
  ]) {
    const response = await apiRequest("/auth/login", { method: "POST", body });
    assert.equal(response.status, 400);
    assert.equal(Object.hasOwn(response.data, "token"), false);
  }

  const oversizedEmailLogin = await apiRequest("/auth/login", {
    method: "POST",
    body: {
      email: `${"a".repeat(243)}@example.com`,
      password: "FarmTech-Test-Password-2026"
    }
  });
  assert.equal(oversizedEmailLogin.status, 400);
  assert.equal(Object.hasOwn(oversizedEmailLogin.data, "token"), false);

  const oversizedLogin = await rawRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: user.email,
      password: "x".repeat(1024 * 1024)
    })
  });
  assert.equal(oversizedLogin.status, 413);
  assert.deepEqual(oversizedLogin.data, {
    success: false,
    message: "Request body is too large."
  });
});

test("parser limits and unexpected error responses are safe and predictable", async () => {
  const malformedJson = await rawRequest("/auth/login", {
    method: "POST",
    body: '{"email":'
  });
  assert.equal(malformedJson.status, 400);
  assert.deepEqual(malformedJson.data, {
    success: false,
    message: "Malformed JSON request."
  });

  const oversizedJson = await rawRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ padding: "x".repeat(1024 * 1024) })
  });
  assert.equal(oversizedJson.status, 413);
  assert.deepEqual(oversizedJson.data, {
    success: false,
    message: "Request body is too large."
  });

  const oversizedUrlEncoded = await rawRequest("/auth/login", {
    method: "POST",
    contentType: "application/x-www-form-urlencoded",
    body: `padding=${"x".repeat(66 * 1024)}`
  });
  assert.equal(oversizedUrlEncoded.status, 413);
  assert.deepEqual(oversizedUrlEncoded.data, {
    success: false,
    message: "Request body is too large."
  });

  const tooManyParameters = await rawRequest("/auth/login", {
    method: "POST",
    contentType: "application/x-www-form-urlencoded",
    body: Array.from({ length: 101 }, (_, index) => `field${index}=${index}`).join("&")
  });
  assert.equal(tooManyParameters.status, 413);
  assert.deepEqual(tooManyParameters.data, {
    success: false,
    message: "Too many request parameters."
  });

  const health = await apiRequest("/health");
  assert.equal(health.status, 200);
  assert.equal(health.data.success, true);

  const normalLogin = await apiRequest("/auth/login", {
    method: "POST",
    body: { email: "missing@example.invalid", password: "valid-password" }
  });
  assert.equal(normalLogin.status, 401);
  assert.deepEqual(normalLogin.data, {
    success: false,
    message: "Invalid email or password."
  });
});

test("error handler exposes only marked client errors and preserves safe validation errors", () => {
  const createResponse = () => {
    const response = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.payload = payload;
        return this;
      }
    };
    return response;
  };

  const validationResponse = createResponse();
  errorHandler(
    { name: "ValidationError", message: "Name is required." },
    { method: "POST", originalUrl: "/api/auth/register" },
    validationResponse
  );
  assert.equal(validationResponse.statusCode, 400);
  assert.deepEqual(validationResponse.payload, {
    success: false,
    message: "Request validation failed."
  });

  const secret = "database-credential-and-secret-value";
  for (const error of [
    { name: "MongoServerError", message: `Internal failure containing ${secret}`, statusCode: 400 },
    { name: "InternalError", message: `Unexpected internal failure containing ${secret}`, status: 400 }
  ]) {
    const unexpectedResponse = createResponse();
    errorHandler(error, { method: "POST", path: "/api/orders" }, unexpectedResponse);
    assert.equal(unexpectedResponse.statusCode, 500);
    assert.deepEqual(unexpectedResponse.payload, {
      success: false,
      message: "Internal server error"
    });
    assert.equal(JSON.stringify(unexpectedResponse.payload).includes(secret), false);
  }

  const clientErrorResponse = createResponse();
  errorHandler(
    createClientError("Requested quantity exceeds available stock.", 409),
    { method: "POST", path: "/api/orders" },
    clientErrorResponse
  );
  assert.equal(clientErrorResponse.statusCode, 409);
  assert.deepEqual(clientErrorResponse.payload, {
    success: false,
    message: "Requested quantity exceeds available stock."
  });
});

test("authentication and profile endpoints reject malformed field types and operator objects", async () => {
  const invalidRegistrations = [
    { name: { first: "Invalid" }, email: "name@example.invalid", password: "password123" },
    { name: "Invalid Email", email: { $ne: null }, password: "password123" },
    { name: "Invalid Password", email: "password@example.invalid", password: { value: "password123" } },
    { name: "Operator Field", email: "operator@example.invalid", password: "password123", options: { $ne: null } },
    ["not", "an", "object"]
  ];

  for (const body of invalidRegistrations) {
    const response = await apiRequest("/auth/register", { method: "POST", body });
    assert.equal(response.status, 400);
    assert.equal(Object.hasOwn(response.data, "token"), false);
  }

  for (const body of [
    { email: { $ne: null }, password: "password123" },
    { email: "login@example.invalid", password: ["password123"] },
    { $set: { role: "ADMIN" } },
    []
  ]) {
    const response = await apiRequest("/auth/login", { method: "POST", body });
    assert.equal(response.status, 400);
    assert.equal(Object.hasOwn(response.data, "token"), false);
  }

  const user = await registerUser({ name: "Profile Validation" });
  for (const body of [
    { name: { $ne: null } },
    { name: "Valid Name", phone: { value: "1234567890" } },
    { name: "Valid Name", location: { $set: "Other location" } },
    []
  ]) {
    const response = await apiRequest("/auth/profile", {
      method: "PUT",
      token: user.token,
      body
    });
    assert.equal(response.status, 400);
  }

  const attemptedPrivilegeChange = await apiRequest("/auth/profile", {
    method: "PUT",
    token: user.token,
    body: {
      name: "Updated Profile Name",
      role: "ADMIN",
      email: "changed@example.invalid",
      password: "attacker-controlled-password"
    }
  });
  assert.equal(attemptedPrivilegeChange.status, 200);
  assert.equal(attemptedPrivilegeChange.data.user.role, "FARMER");
  assert.equal(attemptedPrivilegeChange.data.user.email, user.email);
  assert.equal(Object.hasOwn(attemptedPrivilegeChange.data.user, "password"), false);
});

test("profile text limits accept boundaries, reject changed over-limit values, and preserve legacy values", async () => {
  const user = await registerUser({ name: "Profile Text Limits" });

  const unicodeMaxProfile = await apiRequest("/auth/profile", {
    method: "PUT",
    token: user.token,
    body: { name: "🙂".repeat(100) }
  });
  assert.equal(unicodeMaxProfile.status, 200);
  const unicodeOverProfile = await apiRequest("/auth/profile", {
    method: "PUT",
    token: user.token,
    body: { name: "🙂".repeat(101) }
  });
  assert.equal(unicodeOverProfile.status, 400);

  const maxProfile = await apiRequest("/auth/profile", {
    method: "PUT",
    token: user.token,
    body: {
      name: "न".repeat(100),
      phone: "+".repeat(32),
      location: "क".repeat(200),
      landSize: "५".repeat(50),
      soilType: "黑".repeat(100),
      waterAvailability: "प".repeat(100),
      currentCrop: "क".repeat(100)
    }
  });
  assert.equal(maxProfile.status, 200, maxProfile.data.message);

  for (const [field, value] of [
    ["name", "न".repeat(101)],
    ["phone", "1".repeat(33)],
    ["location", "क".repeat(201)],
    ["landSize", "5".repeat(51)],
    ["soilType", "म".repeat(101)],
    ["waterAvailability", "ज".repeat(101)],
    ["currentCrop", "क".repeat(101)]
  ]) {
    const response = await apiRequest("/auth/profile", {
      method: "PUT",
      token: user.token,
      body: { [field]: value }
    });
    assert.equal(response.status, 400, `${field} over-limit should be rejected.`);
  }

  for (const [field, value] of [
    ["name", { $ne: null }],
    ["phone", 123],
    ["location", []],
    ["landSize", true],
    ["soilType", {}],
    ["waterAvailability", null],
    ["currentCrop", ["crop"]]
  ]) {
    const response = await apiRequest("/auth/profile", {
      method: "PUT",
      token: user.token,
      body: { [field]: value }
    });
    assert.equal(response.status, 400, `${field} non-string should be rejected.`);
  }

  const legacyUserRecord = await User.findById(user.user._id);
  await User.collection.updateOne(
    { _id: legacyUserRecord._id },
    {
      $set: {
        name: "N".repeat(101),
        phone: "9".repeat(33),
        location: "L".repeat(201)
      }
    }
  );

  const legacyUnrelatedUpdate = await apiRequest("/auth/profile", {
    method: "PUT",
    token: user.token,
    body: { phone: "1234567890" }
  });
  assert.equal(legacyUnrelatedUpdate.status, 200);
});

test("protected routes reject missing, malformed, and expired JWTs", async () => {
  const protectedRequests = [
    ["GET", "/products/mine"],
    ["GET", "/orders"],
    ["POST", "/products"],
    ["POST", "/orders"]
  ];

  for (const [method, path] of protectedRequests) {
    const response = await apiRequest(path, { method });
    assert.equal(response.status, 401, `${method} ${path} should require authentication.`);
  }

  for (const token of ["not-a-jwt", expiredToken()]) {
    const invalidToken = await apiRequest("/products/mine", { token });
    assert.equal(invalidToken.status, 401);
  }
});

test("seller listings validate input, enforce ownership, and protect seller identity", async () => {
  const seller = await registerUser({ name: "Listing Owner" });
  const otherSeller = await registerUser({ name: "Other Listing Owner" });
  const product = await createListing(seller, { seller: otherSeller.user._id });
  assert.equal(product.seller, seller.user._id);

  const invalidPrice = await apiRequest("/products", {
    method: "POST",
    token: seller.token,
    body: {
      title: "Invalid Price",
      description: "This product has an invalid price.",
      category: "Tools",
      price: 0,
      quantity: 2,
      unit: "item",
      location: "Test farm"
    }
  });
  assert.equal(invalidPrice.status, 400);

  const fractionalQuantity = await apiRequest("/products", {
    method: "POST",
    token: seller.token,
    body: {
      title: "Fractional Quantity",
      description: "This product has fractional stock.",
      category: "Tools",
      price: 5,
      quantity: 1.5,
      unit: "item",
      location: "Test farm"
    }
  });
  assert.equal(fractionalQuantity.status, 400);

  for (const body of [
    { ...{
      description: "Valid description for the product.",
      category: "Tools",
      price: 5,
      quantity: 1,
      unit: "item",
      location: "Test farm"
    }, title: { $ne: null } },
    {
      title: "Nested Operator",
      description: "A valid description for this product.",
      category: "Tools",
      price: 5,
      quantity: 1,
      unit: "item",
      location: "Test farm",
      metadata: { $set: { seller: otherSeller.user._id } }
    },
    []
  ]) {
    const response = await apiRequest("/products", {
      method: "POST",
      token: seller.token,
      body
    });
    assert.equal(response.status, 400);
  }

  const invalidUpdate = await apiRequest(`/products/${product._id}`, {
    method: "PUT",
    token: seller.token,
    body: { quantity: -1 }
  });
  assert.equal(invalidUpdate.status, 400);

  const invalidUpdatedPrice = await apiRequest(`/products/${product._id}`, {
    method: "PUT",
    token: seller.token,
    body: { price: 0 }
  });
  assert.equal(invalidUpdatedPrice.status, 400);

  const fractionalUpdatedQuantity = await apiRequest(`/products/${product._id}`, {
    method: "PUT",
    token: seller.token,
    body: { quantity: 1.5 }
  });
  assert.equal(fractionalUpdatedQuantity.status, 400);

  const malformedUpdate = await apiRequest(`/products/${product._id}`, {
    method: "PUT",
    token: seller.token,
    body: { title: { $ne: null } }
  });
  assert.equal(malformedUpdate.status, 400);

  const protectedField = await apiRequest(`/products/${product._id}`, {
    method: "PUT",
    token: seller.token,
    body: { seller: otherSeller.user._id }
  });
  assert.equal(protectedField.status, 400);

  const ownerUpdate = await apiRequest(`/products/${product._id}`, {
    method: "PUT",
    token: seller.token,
    body: { title: "Updated test listing", price: 30 }
  });
  assert.equal(ownerUpdate.status, 200);
  assert.equal(ownerUpdate.data.product.title, "Updated test listing");
  assert.equal(ownerUpdate.data.product.price, 30);

  for (const [method, path, body] of [
    ["PUT", `/products/${product._id}`, { title: "Unauthorized edit" }],
    ["PATCH", `/products/${product._id}/status`, { status: "CLOSED" }],
    ["DELETE", `/products/${product._id}`]
  ]) {
    const response = await apiRequest(path, {
      method,
      token: otherSeller.token,
      body
    });
    assert.equal(response.status, 403, `${method} must enforce seller ownership.`);
  }

  const listingStillExists = await apiRequest(`/products/${product._id}`);
  assert.equal(listingStillExists.status, 200);
  assert.equal(listingStillExists.data.product.title, "Updated test listing");

  const ownerDelete = await apiRequest(`/products/${product._id}`, {
    method: "DELETE",
    token: seller.token
  });
  assert.equal(ownerDelete.status, 200);
  const deletedListing = await apiRequest(`/products/${product._id}`);
  assert.equal(deletedListing.status, 404);
});

test("product text limits accept boundaries and reject malformed or over-limit values", async () => {
  const seller = await registerUser({ name: "Product Text Limits" });
  const titleAtLimit = "क".repeat(100);
  const descriptionAtLimit = "क".repeat(2000);
  const unitAtLimit = "क".repeat(50);
  const locationAtLimit = "व".repeat(200);

  const maxListing = await apiRequest("/products", {
    method: "POST",
    token: seller.token,
    body: {
      title: titleAtLimit,
      description: descriptionAtLimit,
      category: "Tools",
      price: 25,
      quantity: 2,
      unit: unitAtLimit,
      location: locationAtLimit
    }
  });
  assert.equal(maxListing.status, 201, maxListing.data.message);

  const unicodeTitleListing = await apiRequest("/products", {
    method: "POST",
    token: seller.token,
    body: {
      title: "🙂".repeat(100),
      description: "Valid Unicode description.",
      category: "Tools",
      price: 25,
      quantity: 2,
      unit: "item",
      location: "Test farm"
    }
  });
  assert.equal(unicodeTitleListing.status, 201);

  for (const [field, value] of [
    ["title", "क".repeat(101)],
    ["description", "क".repeat(2001)],
    ["unit", "क".repeat(51)],
    ["location", "क".repeat(201)]
  ]) {
    const body = {
      title: "Maximum boundary listing",
      description: "Valid description for text-limit testing.",
      category: "Tools",
      price: 25,
      quantity: 2,
      unit: "item",
      location: "Test farm",
      [field]: value
    };
    const response = await apiRequest("/products", {
      method: "POST",
      token: seller.token,
      body
    });
    assert.equal(response.status, 400, `${field} over-limit should be rejected.`);
  }

  for (const [field, value] of [
    ["title", { $ne: null }],
    ["description", []],
    ["unit", 123],
    ["location", true]
  ]) {
    const body = {
      title: "Valid text listing",
      description: "Valid description for text-limit testing.",
      category: "Tools",
      price: 25,
      quantity: 2,
      unit: "item",
      location: "Test farm",
      [field]: value
    };
    const response = await apiRequest("/products", {
      method: "POST",
      token: seller.token,
      body
    });
    assert.equal(response.status, 400, `${field} non-string should be rejected.`);
  }
});

test("product text edits preserve unchanged legacy values over the new limits", async () => {
  const seller = await registerUser({ name: "Legacy Product Text" });
  const product = await createListing(seller);
  const legacyProductRecord = await Product.findById(product._id);

  await Product.collection.updateOne(
    { _id: legacyProductRecord._id },
    {
      $set: {
        title: "L".repeat(101),
        description: "D".repeat(2001),
        unit: "U".repeat(51),
        location: "V".repeat(201)
      }
    }
  );

  const unrelatedUpdate = await apiRequest(`/products/${product._id}`, {
    method: "PUT",
    token: seller.token,
    body: { quantity: 3 }
  });
  assert.equal(unrelatedUpdate.status, 200);

  const unchangedLegacyUpdate = await apiRequest(`/products/${product._id}`, {
    method: "PUT",
    token: seller.token,
    body: {
      title: "L".repeat(101),
      description: "D".repeat(2001),
      unit: "U".repeat(51),
      location: "V".repeat(201),
      quantity: 4
    }
  });
  assert.equal(unchangedLegacyUpdate.status, 200);

  const changedOverLimit = await apiRequest(`/products/${product._id}`, {
    method: "PUT",
    token: seller.token,
    body: { title: "N".repeat(101) }
  });
  assert.equal(changedOverLimit.status, 400);
});

test("product images require safe Data URLs and preserve unchanged legacy values", async (t) => {
  const seller = await registerUser({ name: "Image Security Seller" });
  t.after(async () => {
    await Product.deleteMany({
      seller: seller.user._id,
      title: "Image validation listing"
    });
  });
  const createImage = (mimeType, size = 12, signatureType = mimeType) => {
    const bytes = Buffer.alloc(size, 0x41);
    if (signatureType === "image/jpeg") {
      bytes.set([0xff, 0xd8, 0xff]);
    } else if (signatureType === "image/png") {
      bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    } else if (signatureType === "image/webp") {
      bytes.write("RIFF", 0, "ascii");
      bytes.write("WEBP", 8, "ascii");
    }
    return `data:${mimeType};base64,${bytes.toString("base64")}`;
  };
  const productBody = (images) => ({
    title: "Image validation listing",
    description: "A listing for image security regression checks.",
    category: "Tools",
    price: 25,
    quantity: 2,
    unit: "item",
    location: "Test farm",
    images
  });
  const createWithImages = (images) =>
    apiRequest("/products", {
      method: "POST",
      token: seller.token,
      body: productBody(images)
    });

  const validImages = [
    createImage("image/jpeg"),
    createImage("image/png"),
    createImage("image/webp")
  ];
  const validListing = await createWithImages(validImages);
  assert.equal(validListing.status, 201);
  assert.deepEqual(validListing.data.product.images, validImages);

  const invalidImageCases = [
    ["unsupported MIME type", [createImage("image/gif")]],
    ["malformed Data URL", ["data:image/png;base64"]],
    ["invalid Base64", ["data:image/png;base64,%%%"]],
    ["empty image data", ["data:image/png;base64,"]],
    ["MIME/signature mismatch", [createImage("image/png", 12, "image/jpeg")]],
    ["external URL added as a new image", ["https://example.invalid/image.png"]],
    ["malformed image array", "not-an-array"],
    ["non-string image entry", [null]],
    ["nested image object", [{ data: createImage("image/png") }]]
  ];

  for (const [description, images] of invalidImageCases) {
    const response = await createWithImages(images);
    assert.equal(response.status, 400, `${description} should be rejected.`);
    assert.equal(typeof response.data.message, "string");
  }

  const oversizedImage = await createWithImages([createImage("image/png", 200 * 1024 + 1)]);
  assert.equal(oversizedImage.status, 400);
  assert.match(oversizedImage.data.message, /200 KB/);

  const tooManyImages = await createWithImages(Array.from({ length: 4 }, () => createImage("image/png")));
  assert.equal(tooManyImages.status, 400);
  assert.match(tooManyImages.data.message, /no more than 3/);

  const excessiveCombinedSize = await createWithImages(
    Array.from({ length: 4 }, () => createImage("image/png", 160 * 1024))
  );
  assert.equal(excessiveCombinedSize.status, 400);
  assert.match(excessiveCombinedSize.data.message, /Combined image data/);

  const legacyImageValues = [
    "https://legacy.example.invalid/old-product-photo.png",
    "legacy-image-reference"
  ];
  await Product.updateOne(
    { _id: validListing.data.product._id },
    { $set: { images: legacyImageValues } }
  );

  const unrelatedEdit = await apiRequest(`/products/${validListing.data.product._id}`, {
    method: "PUT",
    token: seller.token,
    body: {
      title: "Updated without changing legacy images",
      images: legacyImageValues
    }
  });
  assert.equal(unrelatedEdit.status, 200);
  assert.deepEqual(unrelatedEdit.data.product.images, legacyImageValues);

  const addedImage = createImage("image/webp");
  const editWithNewImage = await apiRequest(`/products/${validListing.data.product._id}`, {
    method: "PUT",
    token: seller.token,
    body: {
      title: "Updated with a new image",
      images: [...legacyImageValues, addedImage]
    }
  });
  assert.equal(editWithNewImage.status, 200);
  assert.deepEqual(editWithNewImage.data.product.images, [...legacyImageValues, addedImage]);

  const mixedInvalidImage = await apiRequest(`/products/${validListing.data.product._id}`, {
    method: "PUT",
    token: seller.token,
    body: {
      title: "Reject mixed invalid image",
      images: [...legacyImageValues, "data:image/png;base64,%%%"]
    }
  });
  assert.equal(mixedInvalidImage.status, 400);

  const largeLegacyImages = [
    createImage("image/png", 275 * 1024),
    createImage("image/jpeg", 275 * 1024)
  ];
  await Product.updateOne(
    { _id: validListing.data.product._id },
    { $set: { images: largeLegacyImages } }
  );
  const excessiveUpdateSize = await apiRequest(`/products/${validListing.data.product._id}`, {
    method: "PUT",
    token: seller.token,
    body: {
      title: "Reject combined image data over limit",
      images: [...largeLegacyImages, createImage("image/webp", 51 * 1024)]
    }
  });
  assert.equal(excessiveUpdateSize.status, 400);
  assert.match(excessiveUpdateSize.data.message, /Combined image data/);
});

test("marketplace query filters validate inputs and escape search expressions", async () => {
  const seller = await registerUser({ name: "Query Filter Seller" });
  const literalMatch = await createListing(seller, {
    title: "Literal [Bracket] Product",
    description: "A product with literal search characters.",
    category: "Tools",
    type: "SALE",
    location: "Farm (North)+ lane"
  });
  await createListing(seller, {
    title: "Other Marketplace Product",
    description: "A normal item for filter coverage.",
    category: "Seeds",
    type: "RENT",
    location: "South farm"
  });

  for (const query of [
    "category%5B%24ne%5D=Tools",
    "type%5B%24ne%5D=SALE",
    "category=Tools&category=Seeds",
    "type=SALE&type=RENT",
    "category%5Bname%5D=Tools",
    "search%5B%24ne%5D=anything",
    "location%5B%24ne%5D=anything"
  ]) {
    const response = await apiRequest(`/products?${query}`);
    assert.equal(response.status, 400, `${query} should be rejected.`);
  }

  const longSearch = await apiRequest(`/products?search=${"x".repeat(101)}`);
  assert.equal(longSearch.status, 400);
  const longLocation = await apiRequest(`/products?location=${"x".repeat(101)}`);
  assert.equal(longLocation.status, 400);

  const validFilters = new URLSearchParams({
    category: "Tools",
    type: "SALE",
    search: "[Bracket]",
    location: "(North)+"
  });
  const filtered = await apiRequest(`/products?${validFilters.toString()}`);
  assert.equal(filtered.status, 200);
  assert.equal(filtered.data.products.length, 1);
  assert.equal(filtered.data.products[0]._id, literalMatch._id);

  const caseInsensitive = await apiRequest(
    `/products?${new URLSearchParams({ search: "[bRaCkEt]" }).toString()}`
  );
  assert.equal(caseInsensitive.status, 200);
  assert.ok(caseInsensitive.data.products.some((product) => product._id === literalMatch._id));
});

test("customers cannot access seller-only listing operations", async () => {
  const seller = await registerUser({ name: "Role Guard Seller" });
  const customer = await registerUser({ name: "Role Guard Customer", role: "CUSTOMER" });
  const product = await createListing(seller);
  const listingBody = {
    title: "Customer Listing",
    description: "Customer cannot publish this listing.",
    category: "Tools",
    price: 10,
    quantity: 1,
    unit: "item",
    location: "Test farm"
  };

  const customerCreate = await apiRequest("/products", {
    method: "POST",
    token: customer.token,
    body: listingBody
  });
  assert.equal(customerCreate.status, 403);

  const customerListings = await apiRequest("/products/mine", { token: customer.token });
  assert.equal(customerListings.status, 403);

  for (const [method, path, body] of [
    ["PUT", `/products/${product._id}`, { title: "Customer edit attempt" }],
    ["PATCH", `/products/${product._id}/status`, { status: "CLOSED" }],
    ["DELETE", `/products/${product._id}`]
  ]) {
    const response = await apiRequest(path, {
      method,
      token: customer.token,
      body
    });
    assert.equal(response.status, 403, `Customer ${method} must be forbidden.`);
  }

  const unchanged = await apiRequest(`/products/${product._id}`);
  assert.equal(unchanged.status, 200);
  assert.equal(unchanged.data.product.title, product.title);
  assert.equal(unchanged.data.product.seller._id, seller.user._id);
});

test("seller feed is scoped to the token and summarizes available, unavailable, and sold listings", async () => {
  const seller = await registerUser({ name: "Summary Seller" });
  const otherSeller = await registerUser({ name: "Different Summary Seller" });
  const active = await createListing(seller);
  const unavailable = await createListing(seller);
  const sold = await createListing(seller, { quantity: 1 });
  await createListing(otherSeller);

  const closed = await apiRequest(`/products/${unavailable._id}/status`, {
    method: "PATCH",
    token: seller.token,
    body: { status: "CLOSED" }
  });
  assert.equal(closed.status, 200);

  const markSold = await apiRequest(`/products/${sold._id}`, {
    method: "PUT",
    token: seller.token,
    body: { quantity: 0 }
  });
  assert.equal(markSold.status, 200);

  const response = await apiRequest(`/products/mine?seller=${otherSeller.user._id}`, {
    token: seller.token
  });
  assert.equal(response.status, 200);
  assert.equal(response.data.listings.length, 3);
  assert.deepEqual(response.data.summary, {
    total: 3,
    available: 1,
    unavailable: 2,
    sold: 1
  });
  assert.ok(response.data.listings.every((listing) => listing.seller === seller.user._id));
  assert.ok(response.data.listings.some((listing) => listing._id === active._id));
});

test("malformed product IDs are rejected by detail and mutation endpoints", async () => {
  const seller = await registerUser({ name: "Malformed ID Seller" });
  for (const [method, path, body] of [
    ["GET", "/products/not-an-object-id"],
    ["PUT", "/products/not-an-object-id", { title: "Update" }],
    ["PATCH", "/products/not-an-object-id/status", { status: "CLOSED" }],
    ["DELETE", "/products/not-an-object-id"]
  ]) {
    const response = await apiRequest(path, { method, token: seller.token, body });
    assert.equal(response.status, 400, `${method} ${path} should reject malformed IDs.`);
  }
});

test("orders reserve stock, preserve order history, and are visible only to participants", async () => {
  const seller = await registerUser({ name: "Order Seller" });
  const buyer = await registerUser({ name: "Order Buyer", role: "CUSTOMER" });
  const unrelated = await registerUser({ name: "Unrelated User" });
  const product = await createListing(seller, { price: 12, quantity: 4 });

  const purchase = rememberOrder(await apiRequest("/orders", {
    method: "POST",
    token: buyer.token,
    body: {
      productId: product._id,
      quantity: 2,
      buyer: seller.user._id,
      seller: unrelated.user._id
    }
  }));
  assert.equal(purchase.status, 201);
  assert.equal(purchase.data.order.quantity, 2);
  assert.equal(purchase.data.order.totalAmount, 24);
  assert.equal(purchase.data.order.buyer._id, buyer.user._id);
  assert.equal(purchase.data.order.seller._id, seller.user._id);

  const updatedProduct = await apiRequest(`/products/${product._id}`);
  assert.equal(updatedProduct.data.product.quantity, 2);
  assert.equal(updatedProduct.data.product.status, "ACTIVE");

  const buyerOrders = await apiRequest("/orders", { token: buyer.token });
  const sellerOrders = await apiRequest("/orders", { token: seller.token });
  const unrelatedOrders = await apiRequest("/orders", { token: unrelated.token });
  assert.equal(buyerOrders.data.orders.length, 1);
  assert.equal(sellerOrders.data.orders.length, 1);
  assert.equal(unrelatedOrders.data.orders.length, 0);

  const deletion = await apiRequest(`/products/${product._id}`, {
    method: "DELETE",
    token: seller.token
  });
  assert.equal(deletion.status, 409);

  const retainedProduct = await apiRequest(`/products/${product._id}`);
  assert.equal(retainedProduct.status, 200);
  assert.equal(retainedProduct.data.product._id, product._id);
});

test("invalid orders, self-purchases, and unavailable listings do not change inventory", async () => {
  const seller = await registerUser({ name: "Integrity Seller" });
  const buyer = await registerUser({ name: "Integrity Buyer", role: "CUSTOMER" });
  const product = await createListing(seller, { quantity: 2 });
  const soldProduct = await createListing(seller, { quantity: 1 });

  for (const quantity of [0, -1, 1.5, "invalid"]) {
    const response = await apiRequest("/orders", {
      method: "POST",
      token: buyer.token,
      body: { productId: product._id, quantity }
    });
    assert.equal(response.status, 400, `Quantity ${quantity} should be rejected.`);
  }

  const insufficient = rememberOrder(await apiRequest("/orders", {
    method: "POST",
    token: buyer.token,
    body: { productId: product._id, quantity: 3 }
  }));
  assert.equal(insufficient.status, 409);

  const selfPurchase = await apiRequest("/orders", {
    method: "POST",
    token: seller.token,
    body: { productId: product._id, quantity: 1 }
  });
  assert.equal(selfPurchase.status, 403);

  const closeListing = await apiRequest(`/products/${product._id}/status`, {
    method: "PATCH",
    token: seller.token,
    body: { status: "CLOSED" }
  });
  assert.equal(closeListing.status, 200);
  const unavailablePurchase = await apiRequest("/orders", {
    method: "POST",
    token: buyer.token,
    body: { productId: product._id, quantity: 1 }
  });
  assert.equal(unavailablePurchase.status, 409);

  const markSold = await apiRequest(`/products/${soldProduct._id}`, {
    method: "PUT",
    token: seller.token,
    body: { quantity: 0 }
  });
  assert.equal(markSold.status, 200);
  const soldPurchase = await apiRequest("/orders", {
    method: "POST",
    token: buyer.token,
    body: { productId: soldProduct._id, quantity: 1 }
  });
  assert.equal(soldPurchase.status, 409);

  const unchanged = await apiRequest(`/products/${product._id}`);
  const unchangedSold = await apiRequest(`/products/${soldProduct._id}`);
  const orders = await apiRequest("/orders", { token: buyer.token });
  assert.equal(unchanged.data.product.quantity, 2);
  assert.equal(unchanged.data.product.status, "CLOSED");
  assert.equal(unchangedSold.data.product.quantity, 0);
  assert.equal(unchangedSold.data.product.status, "SOLD");
  assert.equal(orders.data.orders.length, 0);
});

test("order requests reject malformed bodies, identifiers, and quantities without side effects", async () => {
  const seller = await registerUser({ name: "Order Validation Seller" });
  const buyer = await registerUser({ name: "Order Validation Buyer", role: "CUSTOMER" });
  const product = await createListing(seller, { quantity: 5, price: 12.5 });

  const invalidBodyResponses = [
    await apiRequest("/orders", { method: "POST", token: buyer.token }),
    ...[null, [], "primitive", 42, true].map((body) =>
      apiRequest("/orders", { method: "POST", token: buyer.token, body })
    )
  ];
  for (const response of await Promise.all(invalidBodyResponses)) {
    assert.equal(response.status, 400);
  }

  const invalidProductIds = [
    undefined,
    null,
    123,
    [],
    {},
    "not-an-object-id",
    "507f1f77bcf86cd79943901g"
  ];
  for (const productId of invalidProductIds) {
    const body = { quantity: 1 };
    if (productId !== undefined) {
      body.productId = productId;
    }
    const response = await apiRequest("/orders", {
      method: "POST",
      token: buyer.token,
      body
    });
    assert.equal(response.status, 400, `Product ID ${String(productId)} should be rejected.`);
  }

  const invalidQuantities = [
    null,
    true,
    false,
    [],
    {},
    "",
    " ",
    "invalid",
    "NaN",
    "Infinity",
    "1.5",
    "1e2",
    0,
    -1,
    1.5,
    Number.MAX_SAFE_INTEGER + 1,
    "9007199254740992"
  ];
  for (const quantity of invalidQuantities) {
    const response = await apiRequest("/orders", {
      method: "POST",
      token: buyer.token,
      body: { productId: product._id, quantity }
    });
    assert.equal(response.status, 400, `Quantity ${String(quantity)} should be rejected.`);
  }

  const malformedJson = await rawRequest("/orders", {
    method: "POST",
    token: buyer.token,
    body: '{"productId":'
  });
  assert.equal(malformedJson.status, 400);
  assert.equal(malformedJson.data.message, "Malformed JSON request.");

  for (const nonFiniteJsonNumber of ["NaN", "Infinity", "-Infinity"]) {
    const response = await rawRequest("/orders", {
      method: "POST",
      token: buyer.token,
      body: `{"productId":"${product._id}","quantity":${nonFiniteJsonNumber}}`
    });
    assert.equal(response.status, 400, `${nonFiniteJsonNumber} is not valid JSON.`);
  }

  const excessiveQuantity = await apiRequest("/orders", {
    method: "POST",
    token: buyer.token,
    body: { productId: product._id, quantity: 6 }
  });
  assert.equal(excessiveQuantity.status, 409);

  const unchangedProduct = await Product.findById(product._id).lean();
  assert.equal(unchangedProduct.quantity, 5);
  assert.equal(await Order.countDocuments({ product: product._id }), 0);
});

test("order totals are checked before stock reservation and quantity defaults only when omitted", async () => {
  const seller = await registerUser({ name: "Order Numeric Safety Seller" });
  const buyer = await registerUser({ name: "Order Numeric Safety Buyer", role: "CUSTOMER" });
  const overflowProduct = await createListing(seller, {
    price: Number.MAX_VALUE,
    quantity: 2
  });

  const overflowOrder = await apiRequest("/orders", {
    method: "POST",
    token: buyer.token,
    body: { productId: overflowProduct._id, quantity: 2 }
  });
  assert.equal(overflowOrder.status, 400);
  assert.match(overflowOrder.data.message, /numeric range/);

  const oversizedSafeTotalProduct = await createListing(seller, {
    price: Number.MAX_SAFE_INTEGER,
    quantity: 2
  });
  const oversizedSafeTotalOrder = await apiRequest("/orders", {
    method: "POST",
    token: buyer.token,
    body: { productId: oversizedSafeTotalProduct._id, quantity: 2 }
  });
  assert.equal(oversizedSafeTotalOrder.status, 400);
  assert.equal(await Order.countDocuments({ product: overflowProduct._id }), 0);
  assert.equal(await Order.countDocuments({ product: oversizedSafeTotalProduct._id }), 0);
  assert.equal((await Product.findById(overflowProduct._id).lean()).quantity, 2);
  assert.equal((await Product.findById(oversizedSafeTotalProduct._id).lean()).quantity, 2);

  const omittedQuantityOrder = rememberOrder(await apiRequest("/orders", {
    method: "POST",
    token: buyer.token,
    body: { productId: oversizedSafeTotalProduct._id, quantity: undefined }
  }));
  assert.equal(omittedQuantityOrder.status, 201);
  assert.equal(omittedQuantityOrder.data.order.quantity, 1);
  assert.equal(omittedQuantityOrder.data.order.totalAmount, Number.MAX_SAFE_INTEGER);

  const numericStringOrder = rememberOrder(await apiRequest("/orders", {
    method: "POST",
    token: buyer.token,
    body: { productId: oversizedSafeTotalProduct._id, quantity: "1" }
  }));
  assert.equal(numericStringOrder.status, 201);
  assert.equal(numericStringOrder.data.order.quantity, 1);

  assert.equal(await Order.countDocuments({ product: overflowProduct._id }), 0);
  assert.equal(await Order.countDocuments({ product: oversizedSafeTotalProduct._id }), 2);
  const remainingOverflowProduct = await Product.findById(overflowProduct._id).lean();
  const remainingSafeTotalProduct = await Product.findById(oversizedSafeTotalProduct._id).lean();
  assert.equal(remainingOverflowProduct.quantity, 2);
  assert.equal(remainingSafeTotalProduct.quantity, 0);
});

test("concurrent buyers cannot oversell the last available unit", async () => {
  const seller = await registerUser({ name: "Race Condition Seller" });
  const buyerOne = await registerUser({ name: "Race Buyer One", role: "CUSTOMER" });
  const buyerTwo = await registerUser({ name: "Race Buyer Two", role: "CUSTOMER" });
  const product = await createListing(seller, { quantity: 1 });

  const responses = await Promise.all([
    apiRequest("/orders", {
      method: "POST",
      token: buyerOne.token,
      body: { productId: product._id, quantity: 1 }
    }),
    apiRequest("/orders", {
      method: "POST",
      token: buyerTwo.token,
      body: { productId: product._id, quantity: 1 }
    })
  ]);
  responses.forEach(rememberOrder);

  assert.deepEqual(
    responses.map((response) => response.status).sort(),
    [201, 409]
  );

  const finalProduct = await apiRequest(`/products/${product._id}`);
  assert.equal(finalProduct.data.product.quantity, 0);
  assert.equal(finalProduct.data.product.status, "SOLD");

  const sellerOrders = await apiRequest("/orders", { token: seller.token });
  assert.equal(sellerOrders.data.orders.length, 1);
  assert.equal(sellerOrders.data.orders[0].quantity, 1);
});
