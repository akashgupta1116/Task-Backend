import * as tasksService from "../services/tasks.service.js";

export const getAllTasks = async (req, res) => {
  const userId = req.user.id;
  const tasks = await tasksService.getAllTasks(userId);

  return res.status(200).json(tasks);
};

export const getTaskById = async (req, res, next) => {
  const id = req.params.id;
  const userId = req.user.id;

  const task = await tasksService.getTaskById(id, userId);

  if (!task) {
    const error = new Error("Task not found");
    error.statusCode = 404;
    return next(error);
  }
  return res.status(200).json({
    task,
  });
};

export const createTask = async (req, res) => {
  const payload = req.body.name;
  const userId = req.user.id;

  if (typeof payload !== "string" || !payload.trim()) {
    return res.status(400).json({
      message: "Valid name is required",
    });
  }

  const task = await tasksService.createTask(payload.trim(), userId);
  return res.status(201).json(task);
};

export const updateTask = async (req, res, next) => {
  const id = req.params.id;
  const userId = req.user.id;
  const name = req.body.name;

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({
      message: "Valid name is required",
    });
  }

  const updateTask = await tasksService.updateTask(id, name.trim(), userId);

  if (!updateTask) {
    const error = new Error("Task not found");
    error.statusCode = 404;
    return next(error);
  }

  return res.status(200).json(updateTask);
};

export const deleteTask = async (req, res, next) => {
  const id = req.params.id;
  const userId = req.user.id;

  const task = await tasksService.deleteTask(id, userId);

  if (!task) {
    const error = new Error("Task not found");
    error.statusCode = 404;
    return next(error);
  }

  return res.status(200).json({
    message: "Deleted successfully",
  });
};
