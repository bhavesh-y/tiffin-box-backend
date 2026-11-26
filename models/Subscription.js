const mongoose = require("mongoose");

const subscriptionSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    cook: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    plan: { type: mongoose.Schema.Types.ObjectId, ref: "Plan", required: true },
    startDate: { type: String, required: true }, // YYYY-MM-DD
    endDate: { type: String, required: true },
    status: { type: String, enum: ["active", "cancelled"], default: "active" },
    pausedDates: [{ type: String }],
    // snapshot from plan at subscribe time so later price changes never alter old bills
    pricePerMeal: { type: Number, required: true },
    mealsPerDay: { type: Number, required: true },
  },
  { timestamps: true }
);

subscriptionSchema.index({ cook: 1, status: 1, startDate: 1, endDate: 1 });
subscriptionSchema.index({ customer: 1, status: 1 });
subscriptionSchema.index({ customer: 1, plan: 1, status: 1 });

module.exports = mongoose.model("Subscription", subscriptionSchema);
