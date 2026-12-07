import { Router } from "express";
import {
  getAllTasks,
  getTaskById,
  createTask,
  deleteTask,
  updateTask,
} from "../controllers/tasks.js";
import authenticate from "../middlewares/auth.middleware.js";

const router = Router();

router.use(authenticate);

router.get("/", getAllTasks);

// READ SINGLE
router.get("/:id", getTaskById);

// CREATE
router.post("/create", createTask);

// UPDATE
router.patch("/edit/:id", updateTask);

// DELETE
router.delete("/delete/:id", deleteTask);

export const taskRoutes = router;
