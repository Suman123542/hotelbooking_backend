const express = require("express");
const {
  listBookings,
  getBooking,
  createBooking,
  approveBooking,
  deleteBooking,
  getReceipt
} = require("../controllers/bookingController");

const router = express.Router();

router.get("/", listBookings);
router.get("/:id", getBooking);
router.get("/:id/receipt", getReceipt);
router.post("/", createBooking);
router.patch("/:id/approval", approveBooking);
router.delete("/:id", deleteBooking);

module.exports = router;
