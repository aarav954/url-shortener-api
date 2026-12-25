const express = require("express");
const { shorten, redirect, getStats, getAnalytics, getMyLinks, deleteLink } = require("../controllers/url.controller");
const asyncHandler = require("../middlewares/asyncHandler");
const { createLimiter, generalLimiter } = require("../middlewares/rateLimiter");
const { validateShortenRequest } = require("../validators/url.validator");
const { optionalAuth, requireAuth } = require("../middlewares/auth");

const router = express.Router();

router.post("/shorten", createLimiter, optionalAuth, validateShortenRequest, asyncHandler(shorten));
router.get("/links", generalLimiter, requireAuth, asyncHandler(getMyLinks));
router.delete("/links/:code", generalLimiter, requireAuth, asyncHandler(deleteLink));
router.get("/stats/:code", generalLimiter,requireAuth, asyncHandler(getStats));
router.get("/analytics/:code", generalLimiter, requireAuth, asyncHandler(getAnalytics));
router.get("/:code", generalLimiter, asyncHandler(redirect));

module.exports = router;