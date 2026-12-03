import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/prisma";

describe("US-05: Comments on a Post", () => {
  beforeEach(async () => {
    await prisma.comment.deleteMany();
    await prisma.post.deleteMany();
  });

  it("creates a comment and lists it under the post", async () => {
    const post = await request(app).post("/api/posts").send({
      title: "Bình nước xanh",
      type: "found",
      category: "Personal",
      location: "Phòng 201"
    });

    const created = await request(app)
      .post(`/api/posts/${post.body.id}/comments`)
      .send({ authorName: "Minh Nhật", content: "Mình để quên bình này, liên hệ Zalo nhé!" });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      postId: post.body.id,
      authorName: "Minh Nhật",
      content: "Mình để quên bình này, liên hệ Zalo nhé!"
    });

    const list = await request(app).get(`/api/posts/${post.body.id}/comments`);
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
  });

  it("returns 400 when comment content is empty", async () => {
    const post = await request(app).post("/api/posts").send({
      title: "Thẻ xe",
      type: "lost",
      category: "Keys",
      location: "Cổng chính"
    });

    const res = await request(app)
      .post(`/api/posts/${post.body.id}/comments`)
      .send({ content: "   " });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/empty/i);
  });

  it("returns 400 when comment exceeds 300 characters", async () => {
    const post = await request(app).post("/api/posts").send({
      title: "Sạc MacBook",
      type: "lost",
      category: "Electronics",
      location: "Thư viện"
    });

    const res = await request(app)
      .post(`/api/posts/${post.body.id}/comments`)
      .send({ content: "x".repeat(301) });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/300/i);
  });

  it("returns 404 when commenting on a non-existent post", async () => {
    const res = await request(app)
      .post("/api/posts/999999/comments")
      .send({ content: "Hello" });
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });
});
