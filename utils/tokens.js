const jwt = require("jsonwebtoken");

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || "tiffin_access_default_secret_fallback";
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "tiffin_refresh_default_secret_fallback";

const signAccess = (user) =>
  jwt.sign({ id: user._id, role: user.role }, ACCESS_SECRET, {
    expiresIn: process.env.ACCESS_TTL || "15m",
  });

const signRefresh = (user) =>
  jwt.sign({ id: user._id }, REFRESH_SECRET, {
    expiresIn: process.env.REFRESH_TTL || "7d",
  });

module.exports = { signAccess, signRefresh };
