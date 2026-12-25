const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");

const createToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

const isValid = (email, password) =>
  typeof email === "string" &&
  typeof password === "string" &&
  email.includes("@") &&
  password.length >= 8;

const signup = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!isValid(email, password)) {
      return res.status(400).json({ error: "Valid email and password of 8+ characters required" });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ email, password: hashed });
    res.status(201).json({ token: createToken(user) });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "Email already registered" });
    }
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!isValid(email, password)) {
      return res.status(400).json({ error: "Valid email and password of 8+ characters required" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Wrong email or password" });
    }
    res.json({ token: createToken(user) });
  } catch (err) {
    next(err);
  }
};

module.exports = { signup, login };