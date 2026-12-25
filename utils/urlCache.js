const { redisClient } = require("../config/redis");

const MAX_TTL = 3600;
const keyFor = (code) => `url:${code}`;

const getCachedUrl = async (code) => {
  try {
    return await redisClient.get(keyFor(code));
  } catch {
    return null;
  }
};

const cacheUrl = async (code, originalUrl, expiresAt) => {
  let ttl = MAX_TTL;
  if (expiresAt) {
    const remaining = Math.floor((expiresAt.getTime() - Date.now()) / 1000);
    ttl = Math.min(MAX_TTL, remaining);
  }
  if (ttl < 1) return;

  try {
    await redisClient.setEx(keyFor(code), ttl, originalUrl);
  } catch (err) {
    console.error("Cache write failed:", err.message);
  }
};

const deleteCachedUrl = async (code) => {
  try {
    await redisClient.del(keyFor(code));
  } catch (err) {
    console.error("Cache delete failed:", err.message);
  }
};

module.exports = { getCachedUrl, cacheUrl, deleteCachedUrl };

