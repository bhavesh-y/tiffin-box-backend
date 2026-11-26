let bcrypt;
try {
  bcrypt = require("bcryptjs");
} catch {
  bcrypt = require("bcrypt");
}

const jwt = require("jsonwebtoken");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const { signAccess, signRefresh } = require("../utils/tokens");

const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "tiffin_refresh_default_secret_fallback";

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  address: u.address,
  role: u.role,
});

const issueTokens = async (user) => {
  const accessToken = signAccess(user);
  const refreshToken = signRefresh(user);
  user.refreshTokenHash = await bcrypt.hash(refreshToken, 10);
  await user.save();
  return { accessToken, refreshToken };
};

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, address, role } = req.body || {};
  if (!name || !email || !password)
    return res.status(400).json({ message: "Name, email and password are required" });
  if (typeof password !== "string" || password.length < 6)
    return res.status(400).json({ message: "Password must be at least 6 characters" });

  const cleanEmail = typeof email === "string" ? email.toLowerCase().trim() : "";
  if (!cleanEmail) return res.status(400).json({ message: "Valid email is required" });

  // admins can never self-register
  const safeRole = role === "cook" ? "cook" : "customer";

  if (await User.findOne({ email: cleanEmail }))
    return res.status(409).json({ message: "Email already registered" });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: String(name).trim(),
    email: cleanEmail,
    phone: phone ? String(phone).trim() : undefined,
    address: address ? String(address).trim() : undefined,
    passwordHash,
    role: safeRole,
  });
  const tokens = await issueTokens(user);
  res.status(201).json({ user: publicUser(user), ...tokens });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = typeof email === "string" ? email.toLowerCase().trim() : "";
  const cleanPassword = typeof password === "string" ? password : "";

  const user = await User.findOne({ email: cleanEmail });
  if (!user || !(await bcrypt.compare(cleanPassword, user.passwordHash)))
    return res.status(401).json({ message: "Wrong email or password" });

  const tokens = await issueTokens(user);
  res.json({ user: publicUser(user), ...tokens });
});

// refresh token rotation: old token stops working once a new pair is issued
exports.refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken || typeof refreshToken !== "string")
    return res.status(400).json({ message: "Refresh token required" });

  let payload;
  try {
    payload = jwt.verify(refreshToken, REFRESH_SECRET);
  } catch {
    return res.status(401).json({ message: "Invalid refresh token" });
  }

  const user = await User.findById(payload.id);
  if (!user || !user.refreshTokenHash || !(await bcrypt.compare(refreshToken, user.refreshTokenHash)))
    return res.status(401).json({ message: "Refresh token revoked" });

  const tokens = await issueTokens(user);
  res.json({ user: publicUser(user), ...tokens });
});

exports.logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user.id, { refreshTokenHash: null });
  res.json({ message: "Logged out" });
});

exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json({ user: publicUser(user) });
});
