const Plan = require("../models/Plan");
const asyncHandler = require("../utils/asyncHandler");

const pick = (b) => {
  const out = {};
  ["name", "type", "mealsPerDay", "pricePerMeal", "durationDays", "active"].forEach((k) => {
    if (b[k] !== undefined) out[k] = b[k];
  });
  return out;
};

// customers see active plans; cooks can pass ?mine=1 to see all of their own; admins see all
exports.list = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.mine === "1" && req.user.role === "cook") {
    filter.cook = req.user.id;
  } else if (req.user.role !== "admin") {
    filter.active = true;
  }
  if (req.query.type) filter.type = req.query.type;
  const plans = await Plan.find(filter).populate("cook", "name").sort("-createdAt");
  res.json(plans);
});

exports.create = asyncHandler(async (req, res) => {
  const plan = await Plan.create({ ...pick(req.body), cook: req.user.id });
  res.status(201).json(plan);
});

exports.update = asyncHandler(async (req, res) => {
  const query = req.user.role === "admin" ? { _id: req.params.id } : { _id: req.params.id, cook: req.user.id };
  const plan = await Plan.findOneAndUpdate(query, pick(req.body), { new: true, runValidators: true });
  if (!plan) return res.status(404).json({ message: "Plan not found" });
  res.json(plan);
});

exports.updateMenu = asyncHandler(async (req, res) => {
  const { weeklyMenu } = req.body;
  if (!Array.isArray(weeklyMenu)) return res.status(400).json({ message: "weeklyMenu must be an array" });
  const query = req.user.role === "admin" ? { _id: req.params.id } : { _id: req.params.id, cook: req.user.id };
  const plan = await Plan.findOneAndUpdate(query, { weeklyMenu }, { new: true, runValidators: true });
  if (!plan) return res.status(404).json({ message: "Plan not found" });
  res.json(plan);
});
