const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");

const PORT = Number(process.env.PORT || 5000);
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const ALLOWED_ROLES = new Set([
  "student",
  "teacher",
  "employee",
  "admin",
  "audit",
  "accounts",
]);
const sessions = new Map();

async function ensureStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });

  try {
    await fs.access(USERS_FILE);
  } catch {
    await fs.writeFile(USERS_FILE, "[]\n");
  }
}

async function readUsers() {
  await ensureStore();
  const raw = await fs.readFile(USERS_FILE, "utf8");
  return JSON.parse(raw);
}

async function writeUsers(users) {
  await ensureStore();
  await fs.writeFile(USERS_FILE, `${JSON.stringify(users, null, 2)}\n`);
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Content-Type": "application/json",
  });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        req.destroy();
        reject(new Error("Request body is too large."));
      }
    });

    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("Invalid JSON request body."));
      }
    });
  });
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

function verifyPassword(password, user) {
  const { hash } = hashPassword(password, user.salt);
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(user.passwordHash, "hex"));
}

function createSession(user) {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, user.id);
  return token;
}

async function getRequestUser(req) {
  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const userId = sessions.get(token);

  if (!userId) {
    return null;
  }

  const users = await readUsers();
  return users.find((item) => item.id === userId) || null;
}

async function requireAdmin(req, res) {
  const user = await getRequestUser(req);

  if (!user) {
    sendJson(res, 401, { message: "Please log in again." });
    return null;
  }

  if (user.role !== "admin") {
    sendJson(res, 403, { message: "Admin access is required." });
    return null;
  }

  return user;
}

function sanitizeRole(role, fallback = "") {
  const cleanRole = String(role || "").trim().toLowerCase();
  return ALLOWED_ROLES.has(cleanRole) ? cleanRole : fallback;
}

async function handleRegister(req, res) {
  const body = await parseBody(req);
  const name = String(body.name || "").trim();
  const email = normalizeEmail(body.email);
  const password = String(body.password || "");
  const role = String(body.role || "student").trim().toLowerCase();

  if (!name || !email || !password) {
    return sendJson(res, 400, { message: "Name, email, and password are required." });
  }

  if (password.length < 6) {
    return sendJson(res, 400, { message: "Password must be at least 6 characters." });
  }

  if (!ALLOWED_ROLES.has(role)) {
    return sendJson(res, 400, { message: "Please choose a valid role." });
  }

  const users = await readUsers();
  if (users.some((user) => user.email === email)) {
    return sendJson(res, 409, { message: "An account with this email already exists." });
  }

  const passwordData = hashPassword(password);
  const user = {
    id: crypto.randomUUID(),
    name,
    email,
    role,
    salt: passwordData.salt,
    passwordHash: passwordData.hash,
    createdAt: new Date().toISOString(),
  };

  users.push(user);
  await writeUsers(users);

  return sendJson(res, 201, {
    token: createSession(user),
    user: publicUser(user),
  });
}

async function handleLogin(req, res) {
  const body = await parseBody(req);
  const email = normalizeEmail(body.email);
  const password = String(body.password || "");
  const users = await readUsers();
  const user = users.find((item) => item.email === email);

  if (!user || !verifyPassword(password, user)) {
    return sendJson(res, 401, { message: "Invalid email or password." });
  }

  return sendJson(res, 200, {
    token: createSession(user),
    user: publicUser(user),
  });
}

async function handleMe(req, res) {
  const user = await getRequestUser(req);

  if (!user) {
    return sendJson(res, 401, { message: "Please log in again." });
  }

  return sendJson(res, 200, { user: publicUser(user) });
}

async function handleGetUsers(req, res) {
  const admin = await requireAdmin(req, res);
  if (!admin) {
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const role = sanitizeRole(url.searchParams.get("role"));
  const users = await readUsers();
  const filteredUsers = role ? users.filter((user) => user.role === role) : users;

  filteredUsers.sort((a, b) => {
    const dateCompare = String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    return dateCompare || String(a.name || "").localeCompare(String(b.name || ""));
  });

  return sendJson(res, 200, { users: filteredUsers.map(publicUser) });
}

async function handleCreateUser(req, res) {
  const admin = await requireAdmin(req, res);
  if (!admin) {
    return;
  }

  const body = await parseBody(req);
  const name = String(body.name || "").trim();
  const email = normalizeEmail(body.email);
  const password = String(body.password || "");
  const role = sanitizeRole(body.role, "student");

  if (!name || !email || !password) {
    return sendJson(res, 400, { message: "Name, email, and password are required." });
  }

  if (password.length < 6) {
    return sendJson(res, 400, { message: "Password must be at least 6 characters." });
  }

  const users = await readUsers();
  if (users.some((user) => user.email === email)) {
    return sendJson(res, 409, { message: "An account with this email already exists." });
  }

  const passwordData = hashPassword(password);
  const user = {
    id: crypto.randomUUID(),
    name,
    email,
    role,
    salt: passwordData.salt,
    passwordHash: passwordData.hash,
    createdAt: new Date().toISOString(),
  };

  users.push(user);
  await writeUsers(users);

  return sendJson(res, 201, { user: publicUser(user) });
}

async function handleUpdateUser(req, res, id) {
  const admin = await requireAdmin(req, res);
  if (!admin) {
    return;
  }

  const body = await parseBody(req);
  const name = String(body.name || "").trim();
  const email = normalizeEmail(body.email);
  const password = String(body.password || "");
  const role = sanitizeRole(body.role);

  if (!name || !email || !role) {
    return sendJson(res, 400, { message: "Name, email, and role are required." });
  }

  const users = await readUsers();
  const userIndex = users.findIndex((user) => user.id === id);

  if (userIndex === -1) {
    return sendJson(res, 404, { message: "User not found." });
  }

  if (users.some((user) => user.email === email && user.id !== id)) {
    return sendJson(res, 409, { message: "An account with this email already exists." });
  }

  users[userIndex] = {
    ...users[userIndex],
    name,
    email,
    role,
  };

  if (password) {
    if (password.length < 6) {
      return sendJson(res, 400, { message: "Password must be at least 6 characters." });
    }

    const passwordData = hashPassword(password);
    users[userIndex].salt = passwordData.salt;
    users[userIndex].passwordHash = passwordData.hash;
  }

  await writeUsers(users);
  return sendJson(res, 200, { user: publicUser(users[userIndex]) });
}

async function handleDeleteUser(req, res, id) {
  const admin = await requireAdmin(req, res);
  if (!admin) {
    return;
  }

  if (admin.id === id) {
    return sendJson(res, 400, { message: "You cannot delete your own admin account." });
  }

  const users = await readUsers();
  const userIndex = users.findIndex((user) => user.id === id);

  if (userIndex === -1) {
    return sendJson(res, 404, { message: "User not found." });
  }

  const [deletedUser] = users.splice(userIndex, 1);
  await writeUsers(users);

  return sendJson(res, 200, { message: "User deleted.", user: publicUser(deletedUser) });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "OPTIONS") {
      return sendJson(res, 204, {});
    }

    if (req.method === "GET" && req.url === "/api/health") {
      return sendJson(res, 200, { status: "ok" });
    }

    if (req.method === "POST" && req.url === "/api/auth/register") {
      return await handleRegister(req, res);
    }

    if (req.method === "POST" && req.url === "/api/auth/login") {
      return await handleLogin(req, res);
    }

    if (req.method === "GET" && req.url === "/api/auth/me") {
      return await handleMe(req, res);
    }

    const usersMatch = req.url.match(/^\/api\/users(?:\/([^/?]+))?(?:\?.*)?$/);
    if (usersMatch) {
      const userId = usersMatch[1] ? decodeURIComponent(usersMatch[1]) : "";

      if (req.method === "GET" && !userId) {
        return await handleGetUsers(req, res);
      }

      if (req.method === "POST" && !userId) {
        return await handleCreateUser(req, res);
      }

      if (req.method === "PUT" && userId) {
        return await handleUpdateUser(req, res, userId);
      }

      if (req.method === "DELETE" && userId) {
        return await handleDeleteUser(req, res, userId);
      }
    }

    return sendJson(res, 404, { message: "Route not found." });
  } catch (error) {
    return sendJson(res, 500, { message: error.message || "Server error." });
  }
});

server.listen(PORT, () => {
  console.log(`Education Manager API running at http://localhost:${PORT}`);
});
