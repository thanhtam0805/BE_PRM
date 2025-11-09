const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");


exports.createOrder = async (req, res) => {
  try {
    const { orderItems, shippingAddress, shippingPrice = 0 } = req.body;

    if (!Array.isArray(orderItems) || orderItems.length === 0) {
      return res.status(400).json({ message: "orderItems must be a non-empty array" });
    }
    if (
      !shippingAddress ||
      !shippingAddress.fullName ||
      !shippingAddress.address ||
      !shippingAddress.city ||
      !shippingAddress.phone
    ) {
      return res.status(400).json({ message: "shippingAddress is incomplete" });
    }

    const productIds = orderItems.map(i => i.product);
    const products = await Product.find({ _id: { $in: productIds } });
    const productMap = new Map(products.map(p => [String(p._id), p]));

    const builtItems = [];
    let itemsPrice = 0;

    for (const item of orderItems) {
      const productId = String(item.product);
      const qty = Number(item.qty) || 0;

      const productDoc = productMap.get(productId);
      if (!productDoc) {
        return res.status(404).json({ message: `Product not found: ${productId}` });
      }
      if (qty < 1) {
        return res.status(400).json({ message: `Invalid qty for product ${productId}` });
      }

      const updated = await Product.findOneAndUpdate(
        { _id: productDoc._id, countInStock: { $gte: qty } },
        { $inc: { countInStock: -qty } },
        { new: true }
      );
      if (!updated) {
        return res.status(400).json({ message: `Insufficient stock for "${productDoc.name}"` });
      }

      builtItems.push({
        product: productDoc._id,
        name: productDoc.name,
        imageUrl: productDoc.imageUrl || "",
        price: productDoc.price,
        qty
      });

      itemsPrice += productDoc.price * qty;
    }

    const shippingFee = Number(shippingPrice) || 0;
    const totalPrice = itemsPrice + shippingFee;

    const order = await Order.create({
      user: req.user.id,
      orderItems: builtItems,
      shippingAddress,
      itemsPrice,
      shippingPrice: shippingFee,
      totalPrice
    });

    return res.status(201).json({ message: "Order created", order });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};


exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};


exports.getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};


exports.getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }
    const order = await Order.findById(id).populate("user", "name email");
    if (!order) return res.status(404).json({ message: "Order not found" });

    // if (req.user.role !== "admin" && String(order.user._id) !== req.user.id) {
    //   return res.status(403).json({ message: "Forbidden" });
    // }

    return res.json( order );
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};


exports.cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const order = await Order.findById(id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (req.user.role !== "admin" && String(order.user) !== req.user.id) {
      return res.status(403).json({ message: "Forbidden" });
    }

    if (order.isCancelled) {
      return res.status(200).json({ message: "Order already cancelled" });
    }

    await Promise.all(
      order.orderItems.map((item) =>
        Product.findByIdAndUpdate(
          item.product,
          { $inc: { countInStock: item.qty } },
          { new: true }
        )
      )
    );

    order.isCancelled = true;
    await order.save();

    return res.json({ message: "Order cancelled and stock restored", orderId: order._id });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};