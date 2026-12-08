import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";

// If JWT_SECRET is not configured, derive a stable secret from the database URL
const SECRET =
  process.env.JWT_SECRET ||
  crypto.createHash("sha256").update("messmate:" + (process.env.DATABASE_URL || "local-dev")).digest("hex");

export type Role = "student" | "manager";
export interface AuthUser {
  id: number;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const signToken = (u: AuthUser) => jwt.sign({ sub: String(u.id), role: u.role }, SECRET, { expiresIn: "7d" });

export function requireAuth(role?: Role) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) throw new HttpError(401, "Please log in");
    try {
      const payload = jwt.verify(token, SECRET) as { sub: string; role: Role };
      req.user = { id: Number(payload.sub), role: payload.role };
    } catch {
      throw new HttpError(401, "Session expired, please log in again");
    }
    if (role && req.user.role !== role) throw new HttpError(403, "You don't have access to this page");
    next();
  };
}

/**
 * Student QR codes rotate every day: MM1.<userId>.<date>.<signature>
 * A screenshot of yesterday's code will not work today.
 */
export function qrCode(userId: number, qrSecret: string, date: string) {
  const sig = crypto.createHmac("sha256", SECRET).update(`${userId}:${date}:${qrSecret}`).digest("base64url").slice(0, 16);
  return `MM1.${userId}.${date}.${sig}`;
}

export function parseQr(code: string): { userId: number; date: string; sig: string } | null {
  const m = /^MM1\.(\d+)\.(\d{4}-\d{2}-\d{2})\.([\w-]{16})$/.exec(code.trim());
  return m ? { userId: Number(m[1]), date: m[2], sig: m[3] } : null;
}
