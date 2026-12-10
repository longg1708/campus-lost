import { Router } from "express";
import { z } from "zod";
import { AuthRequest, optionalAuth } from "../middleware/auth";
import { prisma } from "../prisma";

export const postsRouter = Router();
postsRouter.use(optionalAuth);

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

const updateStatusSchema = z.object({
  status: z.enum(["open", "resolved"], { message: "Status must be 'open' or 'resolved'" })
});

const createCommentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty")
    .max(300, "Comment must be at most 300 characters"),
  authorName: z.string().trim().max(60).optional()
});

const OWNER_INCLUDE = {
  owner: { select: { id: true, name: true } }
} as const;

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]+/gu, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 2)
  );
}

const listPostsQuerySchema = z.object({
  type: z.enum(["lost", "found"]).optional(),
  status: z.enum(["open", "resolved"]).optional(),
  q: z.string().trim().max(100).optional()
});

function parseId(raw: string | string[] | undefined): number | null {
  if (typeof raw !== "string") return null;
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

postsRouter.get("/", async (req, res, next) => {
  try {
    const parsedQuery = listPostsQuerySchema.safeParse({
      type: req.query.type || undefined,
      status: req.query.status || undefined,
      q: typeof req.query.q === "string" ? req.query.q : undefined
    });

    if (!parsedQuery.success) {
      const firstMsg = parsedQuery.error.issues[0]?.message ?? "Invalid query parameters";
      res.status(400).json({ error: firstMsg });
      return;
    }

    const { type, status, q } = parsedQuery.data;
    const posts = await prisma.post.findMany({
      where: {
        ...(type ? { type } : {}),
        ...(status ? { status } : {})
      },
      include: OWNER_INCLUDE,
      orderBy: { createdAt: "desc" }
    });

    if (!q) {
      res.json(posts);
      return;
    }

    const needle = q.toLowerCase();
    const filtered = posts.filter(
      (post) =>
        post.title.toLowerCase().includes(needle) ||
        post.category.toLowerCase().includes(needle) ||
        post.location.toLowerCase().includes(needle) ||
        post.description.toLowerCase().includes(needle)
    );

    res.json(filtered);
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

postsRouter.post("/", async (req: AuthRequest, res, next) => {
  try {
    const parsed = createPostSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstMsg = parsed.error.issues[0]?.message ?? "Invalid request body";
      res.status(400).json({ error: firstMsg });
      return;
    }
    const created = await prisma.post.create({
      data: {
        ...parsed.data,
        ownerId: req.user?.id ?? null
      },
      include: OWNER_INCLUDE
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

postsRouter.put("/:id", async (req: AuthRequest, res, next) => {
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
    if (existing.ownerId !== null && existing.ownerId !== req.user?.id) {
      res.status(403).json({ error: "Forbidden: you do not own this post" });
      return;
    }
    const updated = await prisma.post.update({
      where: { id },
      data: parsed.data,
      include: OWNER_INCLUDE
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

postsRouter.patch("/:id/status", async (req: AuthRequest, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Invalid post ID" });
      return;
    }
    const parsed = updateStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstMsg = parsed.error.issues[0]?.message ?? "Invalid status";
      res.status(400).json({ error: firstMsg });
      return;
    }
    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: "Post not found" });
      return;
    }
    if (existing.ownerId !== null && existing.ownerId !== req.user?.id) {
      res.status(403).json({ error: "Forbidden: you do not own this post" });
      return;
    }
    const updated = await prisma.post.update({
      where: { id },
      data: { status: parsed.data.status },
      include: OWNER_INCLUDE
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

postsRouter.delete("/:id", async (req: AuthRequest, res, next) => {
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
    if (existing.ownerId !== null && existing.ownerId !== req.user?.id) {
      res.status(403).json({ error: "Forbidden: you do not own this post" });
      return;
    }
    await prisma.post.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

postsRouter.get("/:id/comments", async (req, res, next) => {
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
    const comments = await prisma.comment.findMany({
      where: { postId: id },
      orderBy: { createdAt: "asc" }
    });
    res.json(comments);
  } catch (err) {
    next(err);
  }
});

postsRouter.post("/:id/comments", async (req: AuthRequest, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Invalid post ID" });
      return;
    }
    const parsed = createCommentSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstMsg = parsed.error.issues[0]?.message ?? "Invalid comment";
      res.status(400).json({ error: firstMsg });
      return;
    }
    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: "Post not found" });
      return;
    }
    const authorName = parsed.data.authorName || req.user?.name || "Student";
    const comment = await prisma.comment.create({
      data: {
        postId: id,
        authorName,
        content: parsed.data.content
      }
    });
    res.status(201).json(comment);
  } catch (err) {
    next(err);
  }
});

postsRouter.delete("/:id/comments/:commentId", async (req, res, next) => {
  try {
    const postId = parseId(req.params.id);
    const commentId = parseId(req.params.commentId);
    if (!postId || !commentId) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }
    const comment = await prisma.comment.findFirst({
      where: { id: commentId, postId }
    });
    if (!comment) {
      res.status(404).json({ error: "Comment not found" });
      return;
    }
    await prisma.comment.delete({ where: { id: commentId } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

postsRouter.get("/:id/matches", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Invalid post ID" });
      return;
    }
    const source = await prisma.post.findUnique({ where: { id } });
    if (!source) {
      res.status(404).json({ error: "Post not found" });
      return;
    }

    const oppositeType = source.type === "lost" ? "found" : "lost";
    const candidates = await prisma.post.findMany({
      where: { type: oppositeType, status: "open" },
      include: OWNER_INCLUDE,
      orderBy: { createdAt: "desc" }
    });

    const sourceTokens = tokenize(`${source.title} ${source.location} ${source.description}`);
    const sourceCat = source.category.trim().toLowerCase();

    const matches = candidates
      .map((cand) => {
        let score = 0;
        const reasons: string[] = [];

        if (cand.category.trim().toLowerCase() === sourceCat) {
          score += 3;
          reasons.push(`Same category: ${cand.category}`);
        }

        const candTokens = tokenize(`${cand.title} ${cand.location} ${cand.description}`);
        const shared = [...sourceTokens].filter((w) => candTokens.has(w));
        if (shared.length > 0) {
          score += Math.min(shared.length, 4) * 2;
          reasons.push(`Matching keywords: ${shared.slice(0, 3).join(", ")}`);
        }

        return { post: cand, score, reasons };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    res.json(matches);
  } catch (err) {
    next(err);
  }
});
