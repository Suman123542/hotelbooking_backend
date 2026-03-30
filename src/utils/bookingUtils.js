const { daysBetween } = require("./dateUtils");

const roomTypes = ["Single", "Double", "Suite"];
const paymentMethods = ["UPI", "Card", "Net Banking", "Pay at hotel"];
const onlinePaymentMethods = ["UPI", "Card", "Net Banking"];

function isOnlinePaymentMethod(method) {
  return onlinePaymentMethods.includes(method);
}

function makeReceiptNumber(bookingId) {
  return `RCT-${String(bookingId).replace(/[^A-Za-z0-9]/g, "").slice(-12)}`;
}

function deriveStatuses({ paymentMethod, paymentStatus, approvalStatus }) {
  const derivedPaymentStatus = paymentStatus || (paymentMethod === "Pay at hotel" ? "Payment pending" : "Paid online");
  let derivedApprovalStatus = approvalStatus;
  if (!derivedApprovalStatus) {
    derivedApprovalStatus = derivedPaymentStatus === "Paid online" ? "Pending hotel approval" : "Awaiting payment";
  }

  let bookingStatus = "Pending hotel approval";
  if (derivedPaymentStatus !== "Paid online") {
    bookingStatus = "Payment pending";
  } else if (derivedApprovalStatus === "Approved") {
    bookingStatus = "Booking confirmed";
  } else if (derivedApprovalStatus === "Rejected") {
    bookingStatus = "Rejected";
  }

  return {
    paymentStatus: derivedPaymentStatus,
    approvalStatus: derivedApprovalStatus,
    bookingStatus
  };
}

function buildCustomerMessage(status) {
  if (status === "Payment pending") {
    return "Payment is pending. The hotel is not booked yet.";
  }
  if (status === "Pending hotel approval") {
    return "Payment received. Your booking is waiting for hotel owner approval.";
  }
  if (status === "Booking confirmed") {
    return "Hotel owner approved your booking. Your hotel is successfully booked.";
  }
  if (status === "Rejected") {
    return "The hotel owner rejected this booking request.";
  }
  return "Booking status updated.";
}

function createBookingDraft(payload, hotel) {
  const nights = daysBetween(payload.checkin, payload.checkout);
  const roomPrice = hotel.pricePerNight[payload.roomType];
  const totalPrice = nights * roomPrice;

  return {
    guestName: payload.guestName.trim(),
    hotelName: payload.hotelName,
    roomType: payload.roomType,
    paymentMethod: payload.paymentMethod,
    paymentDetails: payload.paymentDetails,
    email: payload.email.trim(),
    mobile: payload.mobile.trim(),
    checkin: payload.checkin,
    checkout: payload.checkout,
    adults: Number(payload.adults),
    children: Number(payload.children || 0),
    requests: (payload.requests || "").trim(),
    nights,
    roomPrice,
    totalPrice
  };
}

function createReceiptPayload(booking, transaction) {
  return {
    receiptNumber: booking.receiptNumber,
    bookingId: booking.bookingId,
    issuedAt: transaction?.createdAt || booking.updatedAt || booking.createdAt,
    guestName: booking.guestName,
    hotelName: booking.hotelName,
    roomType: booking.roomType,
    checkin: booking.checkin,
    checkout: booking.checkout,
    nights: booking.nights,
    amount: booking.totalPrice,
    currency: "INR",
    paymentMethod: booking.paymentMethod,
    paymentStatus: booking.paymentStatus,
    paymentGateway: booking.paymentGateway,
    paymentTransactionId: booking.paymentTransactionId || transaction?.gatewayPaymentId || "",
    paymentOrderId: booking.paymentOrderId || transaction?.gatewayOrderId || "",
    bookingStatus: booking.bookingStatus,
    approvalStatus: booking.approvalStatus,
    customerMessage: booking.customerMessage,
    guestContact: {
      email: booking.email,
      mobile: booking.mobile
    }
  };
}

module.exports = {
  roomTypes,
  paymentMethods,
  onlinePaymentMethods,
  isOnlinePaymentMethod,
  makeReceiptNumber,
  deriveStatuses,
  buildCustomerMessage,
  createBookingDraft,
  createReceiptPayload
};
