const express = require("express");
const { auth, isAdmin } = require("../middleware/auth");
const {
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderById,
  cancelOrder
} = require("../controllers/orderController");

const router = express.Router();

router.post("/", auth, createOrder);             
router.get("/allOrders", auth, getMyOrders);
router.get("/allOrdersAdmin", auth, isAdmin, getAllOrders);
router.get("/:id", auth, getOrderById);
router.put("/:id/cancel", auth, cancelOrder);

module.exports = router;
