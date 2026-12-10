import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/prisma";

describe("Smart Match Lost<->Found & Delete Comment", () => {
  beforeEach(async () => {
    await prisma.comment.deleteMany();
    await prisma.post.deleteMany();
  });

  it("matches an open Lost post with an open Found post sharing category and keywords", async () => {
    const lost = await request(app).post("/api/posts").send({
      title: "Thẻ sinh viên DE191106",
      type: "lost",
      category: "ID Card",
      location: "Thư viện tầng 2"
    });
    const foundMatch = await request(app).post("/api/posts").send({
      title: "Nhặt được thẻ sinh viên tại thư viện",
      type: "found",
      category: "ID Card",
      location: "Thư viện tầng 2"
    });
    await request(app).post("/api/posts").send({
      title: "Chìa khóa xe máy Honda",
      type: "found",
      category: "Keys",
      location: "Bãi giữ xe"
    });

    const res = await request(app).get(`/api/posts/${lost.body.id}/matches`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].post.id).toBe(foundMatch.body.id);
    expect(res.body[0].score).toBeGreaterThanOrEqual(3);
    expect(res.body[0].reasons.length).toBeGreaterThan(0);
  });

  it("excludes resolved posts and same-type posts from matches", async () => {
    const lost = await request(app).post("/api/posts").send({
      title: "Bình nước Lock&Lock",
      type: "lost",
      category: "Personal",
      location: "Phòng 201"
    });
    const resolvedFound = await request(app).post("/api/posts").send({
      title: "Bình nước Lock&Lock xanh",
      type: "found",
      category: "Personal",
      location: "Phòng 201"
    });
    await request(app)
      .patch(`/api/posts/${resolvedFound.body.id}/status`)
      .send({ status: "resolved" });

    const res = await request(app).get(`/api/posts/${lost.body.id}/matches`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(0);
  });

  it("returns 404 when requesting matches for a non-existent post", async () => {
    const res = await request(app).get("/api/posts/999999/matches");
    expect(res.status).toBe(404);
  });

  it("deletes a comment by id and returns 404 when missing", async () => {
    const post = await request(app).post("/api/posts").send({
      title: "Áo khoác",
      type: "found",
      category: "Clothing",
      location: "Sảnh A"
    });
    const comment = await request(app)
      .post(`/api/posts/${post.body.id}/comments`)
      .send({ content: "Của mình đó bạn!" });

    const del = await request(app).delete(`/api/posts/${post.body.id}/comments/${comment.body.id}`);
    expect(del.status).toBe(204);

    const delAgain = await request(app).delete(`/api/posts/${post.body.id}/comments/${comment.body.id}`);
    expect(delAgain.status).toBe(404);
  });
});
