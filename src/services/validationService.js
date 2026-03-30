const { normalizeDate } = require("../utils/dateUtils");
const { roomTypes, paymentMethods } = require("../utils/bookingUtils");

function validateBookingPayload(payload, hotels) {
  const errors = {};
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const hotel = hotels.find((item) => item.name === payload.hotelName);

  if (!payload.checkin) {
    errors.checkin = "Please select check-in date.";
  } else if (normalizeDate(payload.checkin) < today) {
    errors.checkin = "Check-in date cannot be in the past.";
  }

  if (!payload.checkout) {
    errors.checkout = "Please select check-out date.";
  } else if (payload.checkin && normalizeDate(payload.checkout) <= normalizeDate(payload.checkin)) {
    errors.checkout = "Check-out date must be after check-in date.";
  }

  if (!hotel) {
    errors.hotelName = "Please select a valid hotel.";
  }

  if (!payload.roomType || !roomTypes.includes(payload.roomType)) {
    errors.roomType = "Please select a valid room type.";
  }

  if (!payload.paymentMethod || !paymentMethods.includes(payload.paymentMethod)) {
    errors.paymentMethod = "Please select a valid payment method.";
  }

  if (!payload.guestName || payload.guestName.trim().length < 3) {
    errors.guestName = "Guest name must be at least 3 characters.";
  }

  if (!payload.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!payload.mobile || !/^[6-9]\d{9}$/.test(payload.mobile)) {
    errors.mobile = "Enter a valid 10-digit mobile number.";
  }

  const adults = Number.parseInt(payload.adults, 10);
  const children = Number.parseInt(payload.children ?? 0, 10);
  const totalGuests = adults + children;

  if (Number.isNaN(adults) || adults < 1) {
    errors.adults = "At least 1 adult is required.";
  }

  if (Number.isNaN(children) || children < 0) {
    errors.children = "Children count cannot be negative.";
  }

  if (!Number.isNaN(totalGuests) && totalGuests > 10) {
    errors.guests = "Maximum 10 guests allowed.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    hotel,
    adults,
    children,
    totalGuests
  };
}

module.exports = {
  validateBookingPayload
};
