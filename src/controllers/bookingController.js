const Booking = require("../models/Booking");
const Transaction = require("../models/Transaction");
const Hotel = require("../models/Hotel");
const asyncHandler = require("../middleware/asyncHandler");
const { validateBookingPayload } = require("../services/validationService");
const { sendApprovalEmail } = require("../services/emailService");
const { generateId } = require("../utils/idUtils");
const {
  isOnlinePaymentMethod,
  makeReceiptNumber,
  deriveStatuses,
  buildCustomerMessage,
  createBookingDraft,
  createReceiptPayload
} = require("../utils/bookingUtils");

const listBookings = asyncHandler(async (_req, res) => {
  const bookings = await Booking.find().sort({ createdAt: -1 });
  res.json(bookings.map((booking) => ({
    id: booking.bookingId,
    guestName: booking.guestName,
    hotelName: booking.hotelName,
    roomType: booking.roomType,
    checkin: booking.checkin,
    checkout: booking.checkout,
    nights: booking.nights,
    adults: booking.adults,
    children: booking.children,
    paymentMethod: booking.paymentMethod,
    paymentStatus: booking.paymentStatus,
    approvalStatus: booking.approvalStatus,
    bookingStatus: booking.bookingStatus,
    customerMessage: booking.customerMessage,
    email: booking.email,
    mobile: booking.mobile,
    totalPrice: booking.totalPrice,
    receiptNumber: booking.receiptNumber
  })));
});

const getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ bookingId: req.params.id });
  if (!booking) {
    return res.status(404).json({ message: "Booking not found." });
  }

  res.json({
    id: booking.bookingId,
    guestName: booking.guestName,
    hotelName: booking.hotelName,
    roomType: booking.roomType,
    checkin: booking.checkin,
    checkout: booking.checkout,
    nights: booking.nights,
    adults: booking.adults,
    children: booking.children,
    paymentMethod: booking.paymentMethod,
    paymentStatus: booking.paymentStatus,
    approvalStatus: booking.approvalStatus,
    bookingStatus: booking.bookingStatus,
    customerMessage: booking.customerMessage,
    email: booking.email,
    mobile: booking.mobile,
    totalPrice: booking.totalPrice,
    receiptNumber: booking.receiptNumber
  });
});

const createBooking = asyncHandler(async (req, res) => {
  const hotels = await Hotel.find();
  const validation = validateBookingPayload(req.body, hotels);

  if (!validation.valid) {
    return res.status(400).json({ message: "Validation failed.", errors: validation.errors });
  }

  const hotel = validation.hotel;
  const draft = createBookingDraft(req.body, hotel);
  const isOffline = draft.paymentMethod === "Pay at hotel";

  const statusInfo = deriveStatuses({
    paymentMethod: draft.paymentMethod,
    paymentStatus: req.body.paymentStatus || (isOffline ? "Payment pending" : "Paid online"),
    approvalStatus: isOffline ? "Awaiting payment" : "Pending hotel approval"
  });

  if (!isOffline && statusInfo.paymentStatus !== "Paid online") {
    return res.status(400).json({ message: "Online booking is only created after successful payment." });
  }

  const bookingId = generateId("BK");
  const receiptNumber = !isOffline ? makeReceiptNumber(bookingId) : "";

  const booking = await Booking.create({
    bookingId,
    guestName: draft.guestName,
    hotelName: draft.hotelName,
    roomType: draft.roomType,
    checkin: draft.checkin,
    checkout: draft.checkout,
    email: draft.email,
    mobile: draft.mobile,
    adults: draft.adults,
    children: draft.children,
    requests: draft.requests,
    paymentMethod: draft.paymentMethod,
    paymentDetails: req.body.paymentDetails || {},
    paymentStatus: statusInfo.paymentStatus,
    approvalStatus: statusInfo.approvalStatus,
    bookingStatus: statusInfo.bookingStatus,
    customerMessage: buildCustomerMessage(statusInfo.bookingStatus),
    paymentGateway: req.body.paymentGateway || (isOffline ? "Offline" : "Demo Gateway"),
    paymentOrderId: req.body.paymentOrderId || "",
    paymentTransactionId: req.body.paymentTransactionId || "",
    paymentSignature: req.body.paymentSignature || "",
    receiptNumber,
    nights: draft.nights,
    roomPrice: draft.roomPrice,
    totalPrice: draft.totalPrice
  });

  const transaction = await Transaction.create({
    transactionId: generateId("TXN"),
    bookingId: booking.bookingId,
    receiptNumber: booking.receiptNumber,
    guestName: booking.guestName,
    hotelName: booking.hotelName,
    paymentMethod: booking.paymentMethod,
    gateway: booking.paymentGateway,
    gatewayOrderId: booking.paymentOrderId,
    gatewayPaymentId: booking.paymentTransactionId,
    amount: booking.totalPrice,
    currency: "INR",
    status: booking.paymentStatus,
    message: booking.customerMessage
  });

  res.status(201).json({
    message: isOffline
      ? "Request saved. Payment is pending, so the hotel is not booked yet."
      : "Payment successful. Your booking is pending hotel owner approval.",
    booking: {
      id: booking.bookingId,
      bookingStatus: booking.bookingStatus,
      approvalStatus: booking.approvalStatus,
      paymentStatus: booking.paymentStatus,
      receiptNumber: booking.receiptNumber
    },
    transaction,
    receiptAvailable: !isOffline
  });
});

const approveBooking = asyncHandler(async (req, res) => {
  const { action, actor } = req.body;
  if (!["approve", "reject"].includes(action)) {
    return res.status(400).json({ message: "Unsupported approval action." });
  }

  const booking = await Booking.findOne({ bookingId: req.params.id });
  if (!booking) {
    return res.status(404).json({ message: "Booking not found." });
  }

  if (booking.paymentStatus !== "Paid online") {
    return res.status(400).json({ message: "This booking cannot be approved before payment is completed." });
  }

  if (action === "approve") {
    booking.approvalStatus = "Approved";
    booking.bookingStatus = "Booking confirmed";
    booking.customerMessage = buildCustomerMessage("Booking confirmed");
    booking.approvedAt = new Date().toISOString();
    booking.approvedBy = actor || "Hotel owner";
    booking.receiptNumber = booking.receiptNumber || makeReceiptNumber(booking.bookingId);
    await booking.save();

    await sendApprovalEmail({
      to: booking.email,
      guestName: booking.guestName,
      hotelName: booking.hotelName,
      bookingId: booking.bookingId,
      checkin: booking.checkin,
      checkout: booking.checkout
    });
  }

  if (action === "reject") {
    booking.approvalStatus = "Rejected";
    booking.bookingStatus = "Rejected";
    booking.customerMessage = buildCustomerMessage("Rejected");
    booking.approvedAt = new Date().toISOString();
    booking.approvedBy = actor || "Hotel owner";
    await booking.save();

    await Transaction.findOneAndUpdate(
      { bookingId: booking.bookingId },
      {
        status: "Refund review",
        message: "Booking was rejected by hotel owner. Refund review may be required."
      }
    );
  }

  res.json({
    message: action === "approve" ? "Booking approved successfully." : "Booking rejected successfully.",
    booking: {
      id: booking.bookingId,
      bookingStatus: booking.bookingStatus,
      approvalStatus: booking.approvalStatus
    }
  });
});

const deleteBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOneAndDelete({ bookingId: req.params.id });
  if (!booking) {
    return res.status(404).json({ message: "Booking not found." });
  }

  await Transaction.deleteMany({ bookingId: booking.bookingId });
  res.json({ message: "Booking deleted successfully." });
});

const getReceipt = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ bookingId: req.params.id });
  if (!booking) {
    return res.status(404).json({ message: "Booking not found." });
  }

  const transaction = await Transaction.findOne({ bookingId: booking.bookingId });
  res.json(createReceiptPayload(booking, transaction));
});

module.exports = {
  listBookings,
  getBooking,
  createBooking,
  approveBooking,
  deleteBooking,
  getReceipt
};
