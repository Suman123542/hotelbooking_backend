const Booking = require("../models/Booking");
const Transaction = require("../models/Transaction");
const asyncHandler = require("../middleware/asyncHandler");
const { buildReports } = require("../services/reportService");

const getOverview = asyncHandler(async (_req, res) => {
  const [bookings, transactions] = await Promise.all([
    Booking.find(),
    Transaction.find()
  ]);
  res.json(buildReports(bookings, transactions));
});

module.exports = {
  getOverview
};
