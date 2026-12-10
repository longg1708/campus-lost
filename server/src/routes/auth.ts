import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { signToken } from "../middleware/auth";
import { prisma } from "../prisma";

export const authRouter = Router();

const fptEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Invalid email address")
  .refine((val) => val.endsWith("@fpt.edu.vn"), "Email must be an @fpt.edu.vn address");

const registerSchema = z.object({
  email: fptEmailSchema,
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().trim().min(1, "Name is required").max(80)
});

const loginSchema = z.object({
  email: fptEmailSchema,
  password: z.string().min(1, "Password is required")
});

authRouter.post("/register", async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstMsg = parsed.error.issues[0]?.message ?? "Invalid registration input";
      res.status(400).json({ error: firstMsg });
      return;
    }

    const { email, password, name } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(409).json({ error: "Email is already registered" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await prisma.user.create({
      data: { email, passwordHash, name },
      select: { id: true, email: true, name: true, createdAt: true }
    });

    const token = signToken({ id: created.id, email: created.email, name: created.name });
    res.status(201).json({ token, user: created });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstMsg = parsed.error.issues[0]?.message ?? "Invalid login input";
      res.status(400).json({ error: firstMsg });
      return;
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const safeUser = { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt };
    const token = signToken({ id: user.id, email: user.email, name: user.name });
    res.json({ token, user: safeUser });
  } catch (err) {
    next(err);
  }
});
