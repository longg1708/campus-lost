import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma";

export const postsRouter = Router();

const createPostSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(100, "Title must be at most 100 characters"),
  type: z.enum(["lost", "found"], { message: "Type must be 'lost' or 'found'" }),
  category: z.string().trim().min(1, "Category is required").max(50),
  location: z.string().trim().min(1, "Location is required").max(100),
  description: z.string().trim().max(500).optional().default(""),
  contactInfo: z.string().trim().max(100).optional().default("")
});

const updatePostSchema = createPostSchema.partial().extend({
  status: z.enum(["open", "resolved"]).optional()
});

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

postsRouter.get("/", async (_req, res, next) => {
  try {
    const posts = await prisma.post.findMany({
      orderBy: { createdAt: "desc" }
    });
    res.json(posts);
  } catch (err) {
    next(err);
  }
});

postsRouter.get("/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Invalid post ID" });
      return;
    }
    const post = await prisma.post.findUnique({ where: { id } });
    if (!post) {
      res.status(404).json({ error: "Post not found" });
      return;
    }
    res.json(post);
  } catch (err) {
    next(err);
  }
});

postsRouter.post("/", async (req, res, next) => {
  try {
    const parsed = createPostSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstMsg = parsed.error.issues[0]?.message ?? "Invalid request body";
      res.status(400).json({ error: firstMsg });
      return;
    }
    const created = await prisma.post.create({ data: parsed.data });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

postsRouter.put("/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Invalid post ID" });
      return;
    }
    const parsed = updatePostSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstMsg = parsed.error.issues[0]?.message ?? "Invalid request body";
      res.status(400).json({ error: firstMsg });
      return;
    }
    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: "Post not found" });
      return;
    }
    const updated = await prisma.post.update({
      where: { id },
      data: parsed.data
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

postsRouter.delete("/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Invalid post ID" });
      return;
    }
    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: "Post not found" });
      return;
    }
    await prisma.post.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
