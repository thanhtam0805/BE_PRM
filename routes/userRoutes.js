const express = require("express");
const { auth } = require("../middleware/auth");
const { getUser, updateUser, changePassword } = require("../controllers/userController");
const router = express.Router();

router.get("/", auth, getUser);
router.put("/", auth, updateUser);
router.put("/password", auth, changePassword);

module.exports = router;

