const Plan = require("../models/Plan");
const Subscription = require("../models/Subscription");
const DeliveryLog = require("../models/DeliveryLog");
const asyncHandler = require("../utils/asyncHandler");
const { today, addDays, isDate } = require("../utils/dates");

exports.subscribe = asyncHandler(async (req, res) => {
  const plan = await Plan.findOne({ _id: req.body.planId, active: true });
  if (!plan) return res.status(404).json({ message: "Plan not found or inactive" });

  const startDate = isDate(req.body.startDate) ? req.body.startDate : today();
  if (startDate < today()) return res.status(400).json({ message: "Start date cannot be in the past" });
  const duration = Number(plan.durationDays) || 30;
  const endDate = addDays(startDate, duration - 1);

  // Check for real overlapping date interval clash
  const clash = await Subscription.findOne({
    customer: req.user.id,
    plan: plan._id,
    status: "active",
    startDate: { $lte: endDate },
    endDate: { $gte: startDate },
  });
  if (clash) return res.status(409).json({ message: "You already have an active subscription for this time period" });

  const sub = await Subscription.create({
    customer: req.user.id,
    cook: plan.cook,
    plan: plan._id,
    startDate,
    endDate,
    pricePerMeal: plan.pricePerMeal,
    mealsPerDay: plan.mealsPerDay,
  });
  res.status(201).json(sub);
});

exports.mine = asyncHandler(async (req, res) => {
  const subs = await Subscription.find({ customer: req.user.id })
    .populate("plan", "name type")
    .populate("cook", "name phone")
    .sort("-createdAt");
  const t = today();
  res.json(subs.map((s) => ({ ...s.toObject(), expired: s.endDate < t })));
});

const loadOwn = (req) =>
  Subscription.findOne({ _id: req.params.id, customer: req.user.id, status: "active" });

exports.pause = asyncHandler(async (req, res) => {
  const { date } = req.body;
  if (!isDate(date)) return res.status(400).json({ message: "Date must be YYYY-MM-DD" });
  if (date < today()) return res.status(400).json({ message: "Cannot pause a past day" });

  const sub = await loadOwn(req);
  if (!sub) return res.status(404).json({ message: "Active subscription not found" });
  if (date < sub.startDate || date > sub.endDate)
    return res.status(400).json({ message: "Date is outside your plan period" });

  if (sub.pausedDates && sub.pausedDates.includes(date))
    return res.status(400).json({ message: "This date is already paused" });

  const delivered = await DeliveryLog.findOne({ subscription: sub._id, date, status: "delivered" });
  if (delivered)
    return res.status(400).json({ message: "Cannot pause a day that has already been delivered" });

  await Subscription.updateOne({ _id: sub._id }, { $addToSet: { pausedDates: date } });
  // if the cook already generated a pending entry for that day, remove it
  await DeliveryLog.deleteOne({ subscription: sub._id, date, status: "pending" });
  res.json({ message: `Paused ${date}` });
});

exports.resume = asyncHandler(async (req, res) => {
  const { date } = req.body;
  if (!isDate(date)) return res.status(400).json({ message: "Date must be YYYY-MM-DD" });
  if (date < today()) return res.status(400).json({ message: "Cannot resume a past day" });

  const sub = await loadOwn(req);
  if (!sub) return res.status(404).json({ message: "Active subscription not found" });
  if (!sub.pausedDates || !sub.pausedDates.includes(date))
    return res.status(400).json({ message: "This date is not paused" });

  await Subscription.updateOne({ _id: sub._id }, { $pull: { pausedDates: date } });
  res.json({ message: `Resumed ${date}` });
});

exports.cancel = asyncHandler(async (req, res) => {
  const sub = await loadOwn(req);
  if (!sub) return res.status(404).json({ message: "Active subscription not found" });
  sub.status = "cancelled";
  await sub.save();
  await DeliveryLog.deleteMany({ subscription: sub._id, date: { $gte: today() }, status: "pending" });
  res.json({ message: "Subscription cancelled" });
});
