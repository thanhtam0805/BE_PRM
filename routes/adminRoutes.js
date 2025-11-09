const express = require("express");
const { auth, isAdmin } = require("../middleware/auth");
const { getAllUsers, deleteUserById } = require("../controllers/userController");
const router = express.Router();

router.get("/users", auth, isAdmin, getAllUsers);
router.delete("/users/:id", auth, isAdmin, deleteUserById);

module.exports = router;
