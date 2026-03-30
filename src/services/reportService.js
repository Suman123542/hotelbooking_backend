const { isOnlinePaymentMethod } = require("../utils/bookingUtils");

function buildReports(bookings, transactions) {
  const grossRevenue = bookings.reduce((sum, booking) => sum + Number(booking.totalPrice || 0), 0);
  const collectedRevenue = transactions
    .filter((transaction) => transaction.status === "Paid online")
    .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);
  const pendingRevenue = bookings
    .filter((booking) => booking.bookingStatus === "Payment pending")
    .reduce((sum, booking) => sum + Number(booking.totalPrice || 0), 0);

  const revenueByMethodMap = new Map();
  const revenueByHotelMap = new Map();
  const transactionsByStatusMap = new Map();
  const lastSevenDaysMap = new Map();

  for (let index = 6; index >= 0; index -= 1) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - index);
    lastSevenDaysMap.set(date.toISOString().slice(0, 10), 0);
  }

  bookings.forEach((booking) => {
    const paymentLabel = booking.paymentMethod || "Unspecified";
    const hotelLabel = booking.hotelName || "Unknown hotel";
    const bookingValue = Number(booking.totalPrice || 0);

    revenueByMethodMap.set(paymentLabel, (revenueByMethodMap.get(paymentLabel) || 0) + bookingValue);
    revenueByHotelMap.set(hotelLabel, (revenueByHotelMap.get(hotelLabel) || 0) + bookingValue);

    const dayKey = String(booking.createdAt || "").slice(0, 10);
    if (lastSevenDaysMap.has(dayKey)) {
      lastSevenDaysMap.set(dayKey, lastSevenDaysMap.get(dayKey) + bookingValue);
    }
  });

  transactions.forEach((transaction) => {
    const statusLabel = transaction.status || "Unknown";
    transactionsByStatusMap.set(statusLabel, (transactionsByStatusMap.get(statusLabel) || 0) + 1);
  });

  return {
    summary: {
      totalBookings: bookings.length,
      confirmedBookings: bookings.filter((booking) => booking.bookingStatus === "Booking confirmed").length,
      pendingApprovalBookings: bookings.filter((booking) => booking.bookingStatus === "Pending hotel approval").length,
      paymentPendingRequests: bookings.filter((booking) => booking.bookingStatus === "Payment pending").length,
      rejectedBookings: bookings.filter((booking) => booking.bookingStatus === "Rejected").length,
      totalTransactions: transactions.length,
      grossRevenue,
      collectedRevenue,
      pendingRevenue,
      onlinePayments: bookings.filter((booking) => isOnlinePaymentMethod(booking.paymentMethod)).length,
      payAtHotelRequests: bookings.filter((booking) => booking.paymentMethod === "Pay at hotel").length
    },
    revenueByMethod: Array.from(revenueByMethodMap.entries()).map(([label, value]) => ({ label, value })),
    revenueByHotel: Array.from(revenueByHotelMap.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value),
    transactionsByStatus: Array.from(transactionsByStatusMap.entries()).map(([label, value]) => ({ label, value })),
    dailyRevenue: Array.from(lastSevenDaysMap.entries()).map(([label, value]) => ({ label, value }))
  };
}

module.exports = {
  buildReports
};
