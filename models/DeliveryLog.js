const mongoose = require("mongoose");

const deliveryLogSchema = new mongoose.Schema(
  {
    subscription: { type: mongoose.Schema.Types.ObjectId, ref: "Subscription", required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    cook: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true },
    status: { type: String, enum: ["pending", "delivered"], default: "pending" },
    amount: { type: Number, required: true },
    deliveredAt: { type: Date },
  },
  { timestamps: true }
);

// one log per subscription per day -> generating the list twice never duplicates
deliveryLogSchema.index({ subscription: 1, date: 1 }, { unique: true });
deliveryLogSchema.index({ cook: 1, date: 1 });
deliveryLogSchema.index({ customer: 1, date: 1 });

module.exports = mongoose.model("DeliveryLog", deliveryLogSchema);
