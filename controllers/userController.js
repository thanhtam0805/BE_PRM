const mongoose = require("mongoose");
const User = require("../models/User");
const bcrypt = require("bcryptjs");

exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { name } = req.body;
    const updated = await User.findByIdAndUpdate(
      req.user.id,
      { name },
      { new: true }
    ).select("-password");
    res.json({ message: "User updated", user: updated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id);

    const valid = await bcrypt.compare(currentPassword, user.password);
    if (!valid)
      return res.status(400).json({ message: "Current password incorrect" });

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: "Password changed successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// Lấy danh sách tất cả người dùng (có thể tìm theo name/email)
exports.getAllUsers = async (req, res) => {
  try {
    const { q } = req.query;
    const searchCondition = q
      ? {
          $or: [
            { name: new RegExp(q, "i") },
            { email: new RegExp(q, "i") },
          ],
        }
      : {};

    const userList = await User.find(searchCondition)
      .select("-password")
      .sort({ createdAt: -1 });

    return res.json({ users: userList });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// Xóa 1 user theo id (admin không thể tự xóa chính mình)
exports.deleteUserById = async (req, res) => {
  try {
    const { id: userId } = req.params;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (userId === req.user.id) {
      return res
        .status(400)
        .json({ message: "You cannot delete your own account" });
    }

    const deletedUser = await User.findByIdAndDelete(userId);
    if (!deletedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.json({
      message: "User deleted successfully",
      deletedUserId: userId,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};