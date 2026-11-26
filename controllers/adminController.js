const User = require("../models/User");
const Subscription = require("../models/Subscription");
const DeliveryLog = require("../models/DeliveryLog");
const asyncHandler = require("../utils/asyncHandler");
const { isMonth, currentMonth, today } = require("../utils/dates");

exports.users = asyncHandler(async (req, res) => {
  const users = await User.find().select("-passwordHash -refreshTokenHash").sort("-createdAt");
  res.json(users);
});

exports.setRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!["customer", "cook", "admin"].includes(role))
    return res.status(400).json({ message: "Invalid role" });
  if (String(req.params.id) === String(req.user.id))
    return res.status(400).json({ message: "You cannot change your own role" });

  // Invalidate refresh token when role changes to prevent stale permission usage
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role, refreshTokenHash: null },
    { new: true }
  ).select("-passwordHash -refreshTokenHash");
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json(user);
});

exports.reports = asyncHandler(async (req, res) => {
  const month = isMonth(req.query.month) ? req.query.month : currentMonth();

  const [perCook, userCounts, activeSubs] = await Promise.all([
    DeliveryLog.aggregate([
      { $match: { status: "delivered", date: { $gte: `${month}-01`, $lte: `${month}-31` } } },
      { $group: { _id: "$cook", deliveries: { $sum: 1 }, revenue: { $sum: "$amount" } } },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "c" } },
      { $unwind: { path: "$c", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          cookId: "$_id",
          cook: { $ifNull: ["$c.name", "Unknown cook"] },
          deliveries: 1,
          revenue: 1,
        },
      },
      { $sort: { revenue: -1 } },
    ]),
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    Subscription.countDocuments({ status: "active", endDate: { $gte: today() } }),
  ]);

  res.json({
    month,
    perCook,
    activeSubs,
    users: Object.fromEntries(userCounts.map((u) => [u._id, u.count])),
    totalRevenue: perCook.reduce((s, c) => s + (c.revenue || 0), 0),
  });
});
