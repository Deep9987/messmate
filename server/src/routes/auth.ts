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
      role: z.enum(["student", "manager"]).default("student"),
      name: z.string().trim().min(2).max(60),
      email: z.string().trim().email(),
      password: z.string().min(6).max(100),
      rollNo: z.string().trim().min(3).max(20).optional(),
      roomNo: z.string().trim().min(1).max(10).optional(),
      diet: z.enum(["veg", "nonveg"]).default("veg"),
    })
    .superRefine((data, ctx) => {
      if (data.role === "student") {
        if (!data.rollNo) {
          ctx.addIssue({ code: "custom", path: ["rollNo"], message: "Roll number is required for students" });
        }
        if (!data.roomNo) {
          ctx.addIssue({ code: "custom", path: ["roomNo"], message: "Room number is required for students" });
        }
      }
    })
    .parse(req.body);

  const exists =
    body.role === "student"
      ? await one("SELECT 1 FROM users WHERE lower(email) = lower($1) OR roll_no = $2", [body.email, body.rollNo])
      : await one("SELECT 1 FROM users WHERE lower(email) = lower($1)", [body.email]);
  if (exists) {
    throw new HttpError(
      409,
      body.role === "student" ? "An account with this email or roll number already exists" : "An account with this email already exists",
    );
  }

  const user = await one(
    `INSERT INTO users (name, email, password_hash, role, roll_no, room_no, diet, qr_secret)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [
      body.name,
      body.email,
      await bcrypt.hash(body.password, 10),
      body.role,
      body.role === "student" ? body.rollNo : null,
      body.role === "student" ? body.roomNo : null,
      body.diet,
      crypto.randomBytes(12).toString("hex"),
    ],
  );
  res.status(201).json({ token: signToken({ id: user.id, role: user.role }), user: publicUser(user) });
});

authRouter.get("/me", requireAuth(), async (req, res) => {
  const user = await one("SELECT * FROM users WHERE id = $1", [req.user!.id]);
  if (!user) throw new HttpError(401, "Account not found");
  res.json({ user: publicUser(user) });
});
