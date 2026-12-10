import { Router } from "express";
import validate from "../middlewares/validation.middleware.js";
import { loginSchema, registerSchema } from "../schemas/auth.schema.js";
import { login, logout, refresh, register } from "../controllers/auth.js";
import rateLimit from "../middlewares/rateLimit.js";

const router = Router();

router.post("/login", validate(loginSchema), rateLimit, login);

router.post("/register", validate(registerSchema), register);

router.post("/logout", logout);

router.post("/refresh", refresh);

export const authRoutes = router;
