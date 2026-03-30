const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    transactionId: { type: String, required: true, unique: true },
    bookingId: { type: String, required: true },
    receiptNumber: { type: String, trim: true, default: "" },
    guestName: { type: String, trim: true, required: true },
    hotelName: { type: String, trim: true, required: true },
    paymentMethod: { type: String, trim: true, required: true },
    gateway: { type: String, trim: true, default: "" },
    gatewayOrderId: { type: String, trim: true, default: "" },
    gatewayPaymentId: { type: String, trim: true, default: "" },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, trim: true, default: "INR" },
    status: {
      type: String,
      trim: true,
      enum: ["Paid online", "Payment pending", "Refund review", "Refunded", "Payment failed"],
      default: "Payment pending"
    },
    message: { type: String, trim: true, default: "" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Transaction", transactionSchema);
