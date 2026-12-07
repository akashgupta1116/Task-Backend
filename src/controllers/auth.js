import {
  loginService,
  logoutService,
  registerService,
  getUserById,
  refreshService,
} from "../services/auth.service.js";

const REFRESH_TOKEN_EXPIRY_DAYS = Number(
  process.env.JWT_REFRESH_EXPIRES_DAYS || 7
);

const REFRESH_COOKIE_MAX_AGE = REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000;

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await loginService(email, password);

    res.cookie("refreshToken", result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: REFRESH_COOKIE_MAX_AGE,
    });

    return res.status(200).json({
      success: true,
      message: "Login successfully",
      user: user.user,
      token: user.token,
    });
  } catch (err) {
    next(err);
  }
};

export const logout = async (req, res) => {
  try {
    const cookie = req.cookie.refreshToken;
    await logoutService(req.user.id, cookie);
    res.clearCookie("refeshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
    });

    return res.status(200).json({
      success: true,
      message: "Login successfully",
    });
  } catch (err) {
    next(err);
  }
};

export const register = async (req, res) => {
  try {
    const { email, password, name } = req.body;
    const user = await registerService(email, password, name);

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      user,
    });
  } catch (err) {
    next(err);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    const result = await refreshService(refreshToken);

    // Set the rotated refresh token as an HttpOnly cookie.
    res.cookie("refreshToken", result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
      token: result.accessToken,
    });
  } catch (err) {
    next(err);
  }
};

// GET CURRENT USER
export const me = async (req, res, next) => {
  try {
    const user = await getUserById(req.user.id);

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (err) {
    next(err);
  }
};
