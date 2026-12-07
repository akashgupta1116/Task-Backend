import pool from "../config/database.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";

import AppError from "../errors/AppError.js";

const ACCESS_TOKEN_EXPIRY = process.env.JWT_ACCESS_EXPIRES_IN || "15m";

const REFRESH_TOKEN_EXPIRY_DAYS = Number(
  process.env.JWT_REFRESH_EXPIRES_DAYS || 7
);

const generateRefreshToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

const hashRefreshToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

const getRefreshTokenExpiry = () => {
  return new Date(Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
};

const generateAccessToken = (user) => {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
    },
    process.env.JWT_ACCESS_SECRET,
    {
      expiresIn: ACCESS_TOKEN_EXPIRY,
    }
  );
};

export const loginService = async (email, password) => {
  const normalizedEmail = email.trim().toLowerCase();
  const result = await pool.query("SELECT * from users where email = $1", [
    normalizedEmail,
  ]);
  const user = result.rows[0] || null;
  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);

  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  const tokenHash = hashRefreshToken(refreshToken);
  const familyId = crypto.randomUUID();

  await pool.query(
    "INSERT INTO refresh_tokens (user_id, family_id, token_hash, expires_at) VALUES ($1, $2, $3, $4)",
    [user.id, familyId, tokenHash, getRefreshTokenExpiry()]
  );

  const { password_hash, ...safeUser } = user;
  return {
    user: safeUser,
    accessToken,
    refreshToken,
  };
};

export const logoutService = async (userId, refreshToken) => {
  if (!refreshToken) {
    return;
  }

  await pool.query(
    `UPDATE refresh_tokens
     SET revoked_at = NOW()
     WHERE user_id = $1
       AND token_hash = $2
       AND revoked_at IS NULL`,
    [userId, tokenHash]
  );
};

export const registerService = async (name, email, password) => {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [normalizedEmail]
  );

  if (existingUser.rows.length > 0) {
    throw new AppError("Email already registered", 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email, created_at`,
      [name.trim(), normalizedEmail, passwordHash]
    );

    return result.rows[0];
  } catch (error) {
    // Handles concurrent duplicate registration attempts.
    if (error.code === "23505") {
      throw new AppError("Email already registered", 409);
    }

    throw error;
  }
};

export const getUserById = async (userId) => {
  const result = await pool.query(
    `SELECT id, name, email, created_at
       FROM users
       WHERE id = $1`,
    [userId]
  );

  return result.rows[0] || null;
};

export const refreshService = async (refreshToken) => {
  const tokenHash = hashRefreshToken(refreshToken);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `SELECT *
         FROM refresh_tokens
         WHERE token_hash = $1
         FOR UPDATE`,
      [tokenHash]
    );

    const storedToken = result.rows[0];

    if (!storedToken) {
      throw new AppError("Invalid refresh token", 401);
    }

    // Reuse detection: a previously rotated token was presented again.
    if (storedToken.revoked_at) {
      await client.query(
        `UPDATE refresh_tokens
           SET revoked_at = COALESCE(revoked_at, NOW())
           WHERE family_id = $1`,
        [storedToken.family_id]
      );

      await client.query("COMMIT");

      throw new AppError(
        "Refresh token reuse detected. Please log in again.",
        401
      );
    }

    if (new Date(storedToken.expires_at) <= new Date()) {
      throw new AppError("Refresh token expired", 401);
    }

    const userResult = await client.query(
      `SELECT id, name, email, created_at
         FROM users
         WHERE id = $1`,
      [storedToken.user_id]
    );

    const user = userResult.rows[0];

    if (!user) {
      throw new AppError("User not found", 401);
    }

    const newRefreshToken = generateRefreshToken();
    const newTokenHash = hashRefreshToken(newRefreshToken);

    // Revoke the old token.
    await client.query(
      `UPDATE refresh_tokens
         SET revoked_at = NOW()
         WHERE id = $1`,
      [storedToken.id]
    );

    // Store the replacement token in the same family.
    await client.query(
      `INSERT INTO refresh_tokens
          (user_id, family_id, token_hash, expires_at)
         VALUES ($1, $2, $3, $4)`,
      [user.id, storedToken.family_id, newTokenHash, getRefreshTokenExpiry()]
    );

    const accessToken = generateAccessToken(user);

    await client.query("COMMIT");

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
};
