const mongoose = require("mongoose");
const Product = require("../models/Product");

exports.createProduct = async (req, res) => {
  try {
    const { name, description, price, imageUrl, category, countInStock } = req.body;

    if (!name || price === undefined || countInStock === undefined) {
      return res.status(400).json({ message: "name, price, và countInStock là bắt buộc" });
    }

    const product = await Product.create({
      name: name.trim(),
      description: description || "",
      price,
      imageUrl: imageUrl || "",
      category: category || "",
      countInStock,
    });

    res.status(201).json({ message: "Product created", product });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAllProducts = async (req, res) => {
  try {
    const items = await Product.find().sort({ createdAt: -1 });
    res.json( items );
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id))
      return res.status(400).json({ message: "Invalid product ID" });

    const product = await Product.findById(id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    res.json( product );
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id))
      return res.status(400).json({ message: "Invalid product ID" });

    const { name, description, price, imageUrl, category, countInStock } = req.body;

    const updated = await Product.findByIdAndUpdate(
      id,
      { name, description, price, imageUrl, category, countInStock },
      { new: true, runValidators: true }
    );

    if (!updated) return res.status(404).json({ message: "Product not found" });
    res.json({ message: "Product updated", product: updated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id))
      return res.status(400).json({ message: "Invalid product ID" });

    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: "Product not found" });

    res.json({ message: "Product deleted", productId: id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
