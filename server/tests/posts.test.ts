import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/prisma";

describe("Posts API (US-01, US-02, US-04)", () => {
  beforeEach(async () => {
    await prisma.post.deleteMany();
  });

  it("returns 400 when title is empty", async () => {
    const res = await request(app).post("/api/posts").send({
      title: "   ",
      type: "lost",
      category: "ID Card",
      location: "Library"
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/title/i);
  });

  it("returns 400 when title exceeds 100 characters", async () => {
    const res = await request(app).post("/api/posts").send({
      title: "A".repeat(101),
      type: "lost",
      category: "ID Card",
      location: "Library"
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/100/i);
  });

  it("creates a post and returns 201 with id and default open status", async () => {
    const res = await request(app).post("/api/posts").send({
      title: "Thẻ sinh viên DE191106",
      type: "lost",
      category: "ID Card",
      location: "Thư viện tầng 2"
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(Number),
      title: "Thẻ sinh viên DE191106",
      type: "lost",
      status: "open"
    });
  });

  it("filters posts by type and searches case-insensitively (English & Vietnamese)", async () => {
    await request(app).post("/api/posts").send({
      title: "Bình nước Lock&Lock",
      type: "lost",
      category: "Personal",
      location: "Thư viện tầng 2"
    });
    await request(app).post("/api/posts").send({
      title: "Chìa khóa xe máy",
      type: "found",
      category: "Keys",
      location: "Bãi giữ xe"
    });

    const foundOnly = await request(app).get("/api/posts?type=found");
    expect(foundOnly.status).toBe(200);
    expect(foundOnly.body).toHaveLength(1);
    expect(foundOnly.body[0].title).toBe("Chìa khóa xe máy");

    const searchEn = await request(app).get("/api/posts?q=lock");
    expect(searchEn.status).toBe(200);
    expect(searchEn.body).toHaveLength(1);
    expect(searchEn.body[0].title).toBe("Bình nước Lock&Lock");

    const searchVi = await request(app).get(`/api/posts?q=${encodeURIComponent("thư viện")}`);
    expect(searchVi.status).toBe(200);
    expect(searchVi.body).toHaveLength(1);
  });

  it("returns 400 for invalid query filter values", async () => {
    const res = await request(app).get("/api/posts?type=unknown");
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it("returns 404 when fetching a non-existent post", async () => {
    const res = await request(app).get("/api/posts/999999");
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });

  it("marks a post as resolved via PATCH and rejects invalid status with 400", async () => {
    const created = await request(app).post("/api/posts").send({
      title: "Tai nghe AirPods",
      type: "lost",
      category: "Electronics",
      location: "Căng tin"
    });

    const resolved = await request(app)
      .patch(`/api/posts/${created.body.id}/status`)
      .send({ status: "resolved" });
    expect(resolved.status).toBe(200);
    expect(resolved.body.status).toBe("resolved");

    const bad = await request(app)
      .patch(`/api/posts/${created.body.id}/status`)
      .send({ status: "archived" });
    expect(bad.status).toBe(400);
  });

  it("deletes a post and subsequent GET returns 404", async () => {
    const created = await request(app).post("/api/posts").send({
      title: "Áo khoác đen",
      type: "found",
      category: "Clothing",
      location: "Hội trường"
    });

    const del = await request(app).delete(`/api/posts/${created.body.id}`);
    expect(del.status).toBe(204);

    const check = await request(app).get(`/api/posts/${created.body.id}`);
    expect(check.status).toBe(404);
  });
});
