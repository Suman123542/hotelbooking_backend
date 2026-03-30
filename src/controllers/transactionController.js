const Transaction = require("../models/Transaction");
const asyncHandler = require("../middleware/asyncHandler");

const listTransactions = asyncHandler(async (_req, res) => {
  const transactions = await Transaction.find().sort({ createdAt: -1 });
  res.json(
    transactions.map((transaction) => ({
      id: transaction.transactionId,
      bookingId: transaction.bookingId,
      guestName: transaction.guestName,
      hotelName: transaction.hotelName,
      paymentMethod: transaction.paymentMethod,
      gateway: transaction.gateway,
      amount: transaction.amount,
      status: transaction.status,
      createdAt: transaction.createdAt,
      receiptNumber: transaction.receiptNumber
    }))
  );
});

module.exports = {
  listTransactions
};
