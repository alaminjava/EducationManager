const crypto = require("node:crypto");

const sessions = new Map();

function createSession(user) {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, user.id);
  return token;
}

function getSessionUserId(token) {
  return sessions.get(token);
}

module.exports = {
  createSession,
  getSessionUserId,
};
