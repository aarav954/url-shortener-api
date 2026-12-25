const jwt = require("jsonwebtoken");

const readUserId = (req) => {
  const [type, token] = (req.headers.authorization || "").split(" ");
  if (type !== "Bearer" || !token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET).id;
  } catch {
    return null;
  }
};

const requireAuth = (req, res, next) => {
  const userId = readUserId(req);
  if (!userId) return res.status(401).json({ error: "Login required" });
  req.userId = userId;
  next();
};

const optionalAuth = (req, res, next) => {
  req.userId = readUserId(req);
  next();
};

module.exports = { requireAuth, optionalAuth };