const mongoose = require("mongoose");
const { roomTypes, paymentMethods } = require("../utils/bookingUtils");

const paymentDetailsSchema = new mongoose.Schema(
  {
    upiId: { type: String, trim: true, default: "" },
    cardHolderName: { type: String, trim: true, default: "" },
    cardLastFour: { type: String, trim: true, default: "" },
    bankName: { type: String, trim: true, default: "" }
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingId: { type: String, required: true, unique: true },
    guestName: { type: String, required: true, trim: true, minlength: 3 },
    hotelName: { type: String, required: true, trim: true },
    roomType: { type: String, required: true, enum: roomTypes },
    checkin: { type: String, required: true },
    checkout: { type: String, required: true },
    email: {
      type: String,
      required: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email"]
    },
    mobile: {
      type: String,
      required: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, "Invalid mobile"]
    },
    adults: { type: Number, required: true, min: 1, max: 10 },
    children: { type: Number, required: true, min: 0, max: 10 },
    requests: { type: String, trim: true, default: "" },
    paymentMethod: { type: String, required: true, enum: paymentMethods },
    paymentDetails: { type: paymentDetailsSchema, default: () => ({}) },
    paymentStatus: { type: String, required: true, enum: ["Paid online", "Payment pending", "Payment failed"] },
    approvalStatus: { type: String, required: true, enum: ["Approved", "Rejected", "Pending hotel approval", "Awaiting payment"] },
    bookingStatus: { type: String, required: true, enum: ["Booking confirmed", "Pending hotel approval", "Payment pending", "Rejected", "Refund review"] },
    customerMessage: { type: String, trim: true, default: "" },
    paymentGateway: { type: String, trim: true, default: "" },
    paymentOrderId: { type: String, trim: true, default: "" },
    paymentTransactionId: { type: String, trim: true, default: "" },
    paymentSignature: { type: String, trim: true, default: "" },
    receiptNumber: { type: String, trim: true, default: "" },
    nights: { type: Number, required: true, min: 1 },
    roomPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    approvedAt: { type: String, trim: true, default: "" },
    approvedBy: { type: String, trim: true, default: "" }
  },
  { timestamps: true }
);

bookingSchema.pre("validate", function applyBusinessRules(next) {
  const totalGuests = Number(this.adults || 0) + Number(this.children || 0);
  if (totalGuests > 10) {
    this.invalidate("adults", "Maximum 10 guests allowed.");
  }

  const checkin = new Date(this.checkin);
  const checkout = new Date(this.checkout);
  if (Number.isNaN(checkin.getTime()) || Number.isNaN(checkout.getTime())) {
    this.invalidate("checkin", "Check-in and check-out dates must be valid.");
  } else if (checkout <= checkin) {
    this.invalidate("checkout", "Check-out date must be after check-in date.");
  }

  next();
});

module.exports = mongoose.model("Booking", bookingSchema);
