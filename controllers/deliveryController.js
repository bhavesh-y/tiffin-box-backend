const mongoose = require("mongoose");
const Subscription = require("../models/Subscription");
const DeliveryLog = require("../models/DeliveryLog");
const asyncHandler = require("../utils/asyncHandler");
const { today, isDate } = require("../utils/dates");

// THE TWIST: the list is built from live subscriptions, so paused days and expired plans never appear.
exports.dailyList = asyncHandler(async (req, res) => {
  const date = isDate(req.query.date) ? req.query.date : today();
  const cookId = new mongoose.Types.ObjectId(req.user.id);

  const subs = await Subscription.find({
    cook: cookId,
    status: "active",
    startDate: { $lte: date },
    endDate: { $gte: date },     // expired plans excluded
    pausedDates: { $ne: date },  // paused / skipped days excluded
  });

  // drop stale pending entries (customer paused or cancelled after the list was generated)
  await DeliveryLog.deleteMany({
    cook: cookId,
    date,
    status: "pending",
    subscription: { $nin: subs.map((s) => s._id) },
  });

  if (subs.length) {
    try {
      await DeliveryLog.bulkWrite(
        subs.map((s) => ({
          updateOne: {
            filter: { subscription: s._id, date },
            update: {
              $setOnInsert: {
                customer: s.customer,
                cook: cookId,
                status: "pending",
                amount: s.pricePerMeal * s.mealsPerDay,
              },
            },
            upsert: true,
          },
        })),
        { ordered: false }
      );
    } catch (e) {
      // Ignore duplicate key race conditions if parallel requests trigger upsert
      if (e.code !== 11000 && !e.writeErrors?.every((we) => we.code === 11000)) throw e;
    }
  }

  // Sort pending items first (-1), delivered items after, then by creation
  const list = await DeliveryLog.find({ cook: cookId, date })
    .populate("customer", "name phone address")
    .populate({ path: "subscription", select: "mealsPerDay plan", populate: { path: "plan", select: "name type" } })
    .sort({ status: -1, createdAt: 1 });

  res.json({
    date,
    total: list.length,
    delivered: list.filter((l) => l.status === "delivered").length,
    list,
  });
});

exports.markDone = asyncHandler(async (req, res) => {
  const query = req.user.role === "admin" ? { _id: req.params.id } : { _id: req.params.id, cook: req.user.id };
  const log = await DeliveryLog.findOneAndUpdate(
    query,
    { status: "delivered", deliveredAt: new Date() },
    { new: true }
  );
  if (!log) return res.status(404).json({ message: "Delivery not found" });
  res.json(log);
});

exports.undo = asyncHandler(async (req, res) => {
  const query = req.user.role === "admin" ? { _id: req.params.id } : { _id: req.params.id, cook: req.user.id };
  const log = await DeliveryLog.findOneAndUpdate(
    query,
    { status: "pending", $unset: { deliveredAt: "" } },
    { new: true }
  );
  if (!log) return res.status(404).json({ message: "Delivery not found" });
  res.json(log);
});
