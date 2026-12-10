import redisClient from "../config/redis.js";

// basic rate limitter
const rateLimit = async (req, res, next) => {
  try {
    const ip = req.ip;

    const key = `login:${ip}`;

    const count = await redisClient.incr(key);

    if (count == 1) {
      await redisClient.expire(key, 60);
    }

    if (count > 5) {
      return res.status(429).json({
        message: "Too many requests",
      });
    }

    next();
  } catch (err) {
    next(err);
  }
};

export default rateLimit;
