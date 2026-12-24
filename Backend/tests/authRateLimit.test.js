const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { after, before, test } = require("node:test");
const { once } = require("node:events");

process.env.JWT_SECRET = crypto.randomBytes(32).toString("hex");
process.env.AUTH_LOGIN_RATE_LIMIT_WINDOW_MS = "60000";
process.env.AUTH_LOGIN_RATE_LIMIT_MAX = "3";
process.env.AUTH_REGISTER_RATE_LIMIT_WINDOW_MS = "60000";
process.env.AUTH_REGISTER_RATE_LIMIT_MAX = "2";

const app = require("../server");

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, "::1");
  await once(server, "listening");

  const address = server.address();
  assert.ok(address && typeof address !== "string");
  baseUrl = `http://[::1]:${address.port}/api`;
});

after(async () => {
  if (server?.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
      server.closeAllConnections();
    });
  }
});

const post = async (path, body) => {
  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  return {
    status: response.status,
    data: await response.json()
  };
};

test("login allows requests below its limit and returns a safe 429 after the limit", async () => {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await post("/auth/login", {});
    assert.equal(response.status, 400);
  }

  const limited = await post("/auth/login", {
    email: "private@example.invalid",
    password: "must-not-be-echoed"
  });
  assert.equal(limited.status, 429);
  assert.deepEqual(limited.data, {
    success: false,
    message: "Too many login attempts. Please try again later."
  });
  assert.equal(JSON.stringify(limited.data).includes("must-not-be-echoed"), false);
  assert.equal(Object.hasOwn(limited.data, "token"), false);
});

test("registration has an independent limit and unrelated routes remain available", async () => {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await post("/auth/register", {});
    assert.equal(response.status, 400);
  }

  const limited = await post("/auth/register", {
    email: "private@example.invalid",
    password: "must-not-be-echoed"
  });
  assert.equal(limited.status, 429);
  assert.deepEqual(limited.data, {
    success: false,
    message: "Too many registration attempts. Please try again later."
  });
  assert.equal(JSON.stringify(limited.data).includes("must-not-be-echoed"), false);
  assert.equal(Object.hasOwn(limited.data, "token"), false);

  const health = await fetch(`${baseUrl}/health`);
  assert.equal(health.status, 200);
});
