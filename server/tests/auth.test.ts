import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/prisma";

describe("US-03: Student Auth & Post Ownership", () => {
  beforeEach(async () => {
    await prisma.post.deleteMany();
    await prisma.user.deleteMany();
  });

  it("rejects registration when password is shorter than 8 characters", async () => {
    const res = await request(app).post("/api/auth/register").send({
      email: "short@fpt.edu.vn",
      password: "123",
      name: "Short Pass"
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/8/i);
  });

  it("rejects registration and login for non-@fpt.edu.vn emails", async () => {
    const reg = await request(app).post("/api/auth/register").send({
      email: "student@gmail.com",
      password: "password123",
      name: "Gmail User"
    });
    expect(reg.status).toBe(400);
    expect(reg.body.error).toMatch(/@fpt\.edu\.vn/i);

    const login = await request(app).post("/api/auth/login").send({
      email: "student@gmail.com",
      password: "password123"
    });
    expect(login.status).toBe(400);
    expect(login.body.error).toMatch(/@fpt\.edu\.vn/i);
  });

  it("registers a student, hashes password with bcrypt, and never returns passwordHash", async () => {
    const res = await request(app).post("/api/auth/register").send({
      email: "long@fpt.edu.vn",
      password: "password123",
      name: "Tiểu Long"
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({
      email: "long@fpt.edu.vn",
      name: "Tiểu Long"
    });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();

    const dbUser = await prisma.user.findUnique({ where: { email: "long@fpt.edu.vn" } });
    expect(dbUser).not.toBeNull();
    expect(dbUser!.passwordHash).not.toBe("password123");
    expect(dbUser!.passwordHash.startsWith("$2")).toBe(true);
  });

  it("rejects duplicate email registration with 409", async () => {
    const payload = { email: "dup@fpt.edu.vn", password: "password123", name: "User One" };
    await request(app).post("/api/auth/register").send(payload);
    const res = await request(app).post("/api/auth/register").send(payload);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already/i);
  });

  it("logs in with valid credentials and rejects wrong password with 401", async () => {
    await request(app).post("/api/auth/register").send({
      email: "quan@fpt.edu.vn",
      password: "password123",
      name: "Hồng Quân"
    });

    const ok = await request(app).post("/api/auth/login").send({
      email: "quan@fpt.edu.vn",
      password: "password123"
    });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toEqual(expect.any(String));

    const bad = await request(app).post("/api/auth/login").send({
      email: "quan@fpt.edu.vn",
      password: "wrongpassword"
    });
    expect(bad.status).toBe(401);
    expect(bad.body.error).toMatch(/invalid/i);
  });

  it("forbids User B from editing or deleting User A's post (403)", async () => {
    const regA = await request(app).post("/api/auth/register").send({
      email: "usera@fpt.edu.vn",
      password: "password123",
      name: "User A"
    });
    const regB = await request(app).post("/api/auth/register").send({
      email: "userb@fpt.edu.vn",
      password: "password123",
      name: "User B"
    });

    const created = await request(app)
      .post("/api/posts")
      .set("Authorization", `Bearer ${regA.body.token}`)
      .send({
        title: "Chìa khóa phòng KTX",
        type: "lost",
        category: "Keys",
        location: "Sảnh A"
      });
    expect(created.status).toBe(201);
    const postId = created.body.id;

    const putRes = await request(app)
      .put(`/api/posts/${postId}`)
      .set("Authorization", `Bearer ${regB.body.token}`)
      .send({ title: "Hacked title" });
    expect(putRes.status).toBe(403);

    const delRes = await request(app)
      .delete(`/api/posts/${postId}`)
      .set("Authorization", `Bearer ${regB.body.token}`);
    expect(delRes.status).toBe(403);

    const stillThere = await request(app).get(`/api/posts/${postId}`);
    expect(stillThere.status).toBe(200);
    expect(stillThere.body.title).toBe("Chìa khóa phòng KTX");
  });

  it("allows owner User A to edit and delete their own post", async () => {
    const regA = await request(app).post("/api/auth/register").send({
      email: "owner@fpt.edu.vn",
      password: "password123",
      name: "Owner"
    });

    const created = await request(app)
      .post("/api/posts")
      .set("Authorization", `Bearer ${regA.body.token}`)
      .send({
        title: "Sạc laptop Asus",
        type: "found",
        category: "Electronics",
        location: "Phòng 305"
      });
    const postId = created.body.id;

    const putRes = await request(app)
      .put(`/api/posts/${postId}`)
      .set("Authorization", `Bearer ${regA.body.token}`)
      .send({ location: "Phòng 306" });
    expect(putRes.status).toBe(200);
    expect(putRes.body.location).toBe("Phòng 306");

    const delRes = await request(app)
      .delete(`/api/posts/${postId}`)
      .set("Authorization", `Bearer ${regA.body.token}`);
    expect(delRes.status).toBe(204);
  });
});
