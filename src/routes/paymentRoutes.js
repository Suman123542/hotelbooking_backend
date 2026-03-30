const express = require("express");
const { getConfig, createOrder, verifyPayment } = require("../controllers/paymentController");

const router = express.Router();

router.get("/config", getConfig);
router.post("/create-order", createOrder);
router.post("/verify", verifyPayment);

module.exports = router;
