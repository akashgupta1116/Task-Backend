import pool from "../config/database.js";

export const getAllTasks = async () => {
  const tasks = await pool.query("Select * from tasks");
  return tasks.rows;
};

export const getTaskById = async (id) => {
  const tasks = await pool.query(`Select * from tasks where id = $1`, [id]);
  return tasks.rows[0] || null;
};

export const createTask = async (name) => {
  const tasks = await pool.query(
    `Insert into tasks (name) values ($1) Returning *`,
    [name]
  );

  return tasks.rows[0] || null;
};

export const updateTask = async (id, name) => {
  const tasks = await pool.query(
    `Update tasks SET name = $1 where id = $2 Returning *`,
    [name, id]
  );

  return tasks.rows[0] || null;
};

export const deleteTask = async (id) => {
  const tasks = await pool.query(
    `Delete from tasks where id = $1 Returning *`,
    [id]
  );

  return tasks.rows[0] || null;
};
