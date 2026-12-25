const express = require("express");
const { signup, login } = require("../controllers/auth.controller");
const { requireAuth } = require("../middlewares/auth");

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.get("/me", requireAuth, (req, res) => res.json({ userId: req.userId }));
module.exports = router;