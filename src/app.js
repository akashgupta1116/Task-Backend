import express from "express";
import { taskRoutes } from "./routes/tasks.routes.js";
import loggerMiddleware from "./middlewares/logger.middleware.js";
import errorMiddleware from "./middlewares/error.middleware.js";
import cookieParser from "cookie-parser";
import { authRoutes } from "./routes/auth.routes.js";

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use(loggerMiddleware);

app.use("/tasks", taskRoutes);
app.use("/auth", authRoutes);

app.use(errorMiddleware);

export default app;
