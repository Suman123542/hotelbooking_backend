const crypto = require("crypto");
let Razorpay;

try {
  Razorpay = require("razorpay");
} catch (error) {
  Razorpay = null;
}

const Hotel = require("../models/Hotel");
const asyncHandler = require("../middleware/asyncHandler");
const { generateId } = require("../utils/idUtils");
const { onlinePaymentMethods } = require("../utils/bookingUtils");
const { daysBetween } = require("../utils/dateUtils");
const { validateBookingPayload } = require("../services/validationService");

const razorpayKeyId = () => process.env.RAZORPAY_KEY_ID || "";
const razorpayKeySecret = () => process.env.RAZORPAY_KEY_SECRET || "";

const getRazorpayClient = () => {
  const keyId = razorpayKeyId();
  const keySecret = razorpayKeySecret();
  if (!Razorpay || !keyId || !keySecret) return null;
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
};

const getConfig = asyncHandler(async (_req, res) => {
  const keyId = razorpayKeyId();
  const keySecret = razorpayKeySecret();
  const enabled = Boolean(Razorpay && keyId && keySecret);

  res.json({
    provider: "Razorpay",
    onlineEnabled: enabled,
    webhookEnabled: false,
    keyId: enabled ? keyId : "",
    demoMode: !enabled,
    supportedMethods: ["UPI", "Card", "Net Banking", "Pay at hotel"]
  });
});

const createOrder = asyncHandler(async (req, res) => {
  const hotels = await Hotel.find();
  const { valid, errors } = validateBookingPayload(req.body, hotels);

  if (!valid) {
    return res.status(400).json({ message: "Validation failed.", errors });
  }

  if (!onlinePaymentMethods.includes(req.body.paymentMethod)) {
    return res.status(400).json({ message: "Selected payment method does not require an online order." });
  }

  const client = getRazorpayClient();
  const hotel = hotels.find((item) => item.name === req.body.hotelName);
  const nights = daysBetween(req.body.checkin, req.body.checkout);
  const roomPrice = hotel?.pricePerNight?.[req.body.roomType];
  const totalPrice = roomPrice ? nights * roomPrice : 0;

  if (!client || !totalPrice) {
    return res.json({
      demoMode: true,
      provider: "Demo Gateway",
      order: {
        id: generateId("demo_order"),
        amount: (totalPrice || 0) * 100,
        currency: "INR"
      },
      amount: totalPrice || 0,
      currency: "INR",
      message: "Razorpay keys are not configured, demo online payment mode is active."
    });
  }

  const order = await client.orders.create({
    amount: totalPrice * 100,
    currency: "INR",
    receipt: generateId("receipt"),
    notes: {
      hotelName: req.body.hotelName,
      guestName: req.body.guestName,
      roomType: req.body.roomType
    }
  });

  return res.json({ demoMode: false, provider: "Razorpay", order, amount: totalPrice, currency: "INR" });
});

const verifyPayment = asyncHandler(async (req, res) => {
  const keySecret = razorpayKeySecret();
  const enabled = Boolean(Razorpay && keySecret);

  if (!enabled) {
    return res.json({ verified: true, provider: "Demo Gateway", demoMode: true });
  }

  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body;
  if (!orderId || !paymentId || !signature) {
    return res.status(400).json({ message: "Payment verification payload is incomplete." });
  }

  const payload = `${orderId}|${paymentId}`;
  const expectedSignature = crypto.createHmac("sha256", keySecret).update(payload).digest("hex");
  if (expectedSignature !== signature) {
    return res.status(400).json({ message: "Payment signature verification failed." });
  }

  return res.json({ verified: true, provider: "Razorpay", demoMode: false });
});

module.exports = {
  getConfig,
  createOrder,
  verifyPayment
};
