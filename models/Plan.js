const mongoose = require("mongoose");

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const planSchema = new mongoose.Schema(
  {
    cook: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ["veg", "nonveg"], required: true },
    mealsPerDay: { type: Number, min: 1, max: 3, default: 1 },
    pricePerMeal: { type: Number, min: 1, required: true },
    durationDays: { type: Number, min: 1, default: 30 },
    active: { type: Boolean, default: true },
    weeklyMenu: [
      {
        _id: false,
        day: { type: String, enum: DAYS },
        items: { type: String, trim: true },
      },
    ],
  },
  { timestamps: true }
);

planSchema.index({ cook: 1, active: 1 });
planSchema.index({ active: 1 });

module.exports = mongoose.model("Plan", planSchema);
