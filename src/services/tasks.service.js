import pool from "../config/database.js";
import redisClient from "../config/redis.js";

const invalidateTaskCache = async (userId) => {
  try {
    await redisClient.del(`tasks:${userId}`);
  } catch (err) {
    console.error("Cache invalidation failed:", err.message);
  }
};

export const getAllTasks = async (userId) => {
  const cacheKey = `tasks:${userId}`;

  try {
    const allTasks = await redisClient.get(cacheKey);
    if (allTasks !== null) {
      console.log("Cache hit");
      return JSON.parse(allTasks);
    }
  } catch (err) {
    console.error("Redis cache read failed:", err.message);
  }
  console.log("Cache miss");

  const tasks = await pool.query("Select * from tasks where user_id = $1", [
    userId,
  ]);

  try {
    await redisClient.set(cacheKey, JSON.stringify(tasks.rows), {
      EX: 60,
    });
  } catch (error) {
    console.error("Redis cache write failed:", error.message);
  }

  return tasks.rows;
};

export const getTaskById = async (id, userId) => {
  const tasks = await pool.query(
    `Select * from tasks where id = $1 AND user_id = $2`,
    [id, userId]
  );
  return tasks.rows[0] || null;
};

export const createTask = async (name, userId) => {
  const tasks = await pool.query(
    `Insert into tasks (name, user_id) values ($1, $2) Returning *`,
    [name, userId]
  );

  await invalidateTaskCache(userId);

  return tasks.rows[0] || null;
};

export const updateTask = async (id, name, userId) => {
  const tasks = await pool.query(
    `Update tasks SET name = $1 where id = $2 AND user_id = $3 Returning *`,
    [name, id, userId]
  );

  if (tasks.rows.length > 0) {
    await invalidateTaskCache(userId);
  }

  return tasks.rows[0] || null;
};

export const deleteTask = async (id, userId) => {
  const tasks = await pool.query(
    `Delete from tasks where id = $1 and user_id = $2 Returning *`,
    [id, userId]
  );

  if (tasks.rows.length > 0) {
    await invalidateTaskCache(userId);
  }

  return tasks.rows[0] || null;
};
