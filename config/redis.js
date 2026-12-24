const { createClient } = require("redis");

const redisClient = createClient({
  url: process.env.REDIS_URL,
  disableOfflineQueue: true,
});

redisClient.on("ready", () => console.log("Redis connected"));
redisClient.on("error", (err) => console.error("Redis error:", err.message));

const connectRedis = () => {
  redisClient.connect().catch((err) => console.error("Redis connect failed:", err.message));
};

module.exports = { redisClient, connectRedis };