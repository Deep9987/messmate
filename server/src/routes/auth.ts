import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { z } from "zod";
import { one } from "../lib/db.js";
import { HttpError, requireAuth, signToken } from "../lib/auth.js";

export const authRouter = Router();

const publicUser = (u: any) => ({
  id: u.id, name: u.name, email: u.email, role: u.role, rollNo: u.roll_no, roomNo: u.room_no, diet: u.diet,
});

authRouter.post("/login", async (req, res) => {
  const body = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(req.body);
  const user = await one("SELECT * FROM users WHERE lower(email) = lower($1)", [body.email]);
  if (!user || !(await bcrypt.compare(body.password, user.password_hash))) {
    throw new HttpError(401, "Wrong email or password");
  }
  res.json({ token: signToken({ id: user.id, role: user.role }), user: publicUser(user) });
});

authRouter.post("/register", async (req, res) => {
  const body = z
    .object({
      name: z.string().trim().min(2).max(60),
      email: z.string().trim().email(),
      password: z.string().min(6).max(100),
      rollNo: z.string().trim().min(3).max(20),
      roomNo: z.string().trim().min(1).max(10),
      diet: z.enum(["veg", "nonveg"]),
    })
    .parse(req.body);
  const exists = await one("SELECT 1 FROM users WHERE lower(email) = lower($1) OR roll_no = $2", [body.email, body.rollNo]);
  if (exists) throw new HttpError(409, "An account with this email or roll number already exists");
  const user = await one(
    `INSERT INTO users (name, email, password_hash, role, roll_no, room_no, diet, qr_secret)
     VALUES ($1, $2, $3, 'student', $4, $5, $6, $7) RETURNING *`,
    [body.name, body.email, await bcrypt.hash(body.password, 10), body.rollNo, body.roomNo, body.diet, crypto.randomBytes(12).toString("hex")],
  );
  res.status(201).json({ token: signToken({ id: user.id, role: user.role }), user: publicUser(user) });
});

authRouter.get("/me", requireAuth(), async (req, res) => {
  const user = await one("SELECT * FROM users WHERE id = $1", [req.user!.id]);
  if (!user) throw new HttpError(401, "Account not found");
  res.json({ user: publicUser(user) });
});
