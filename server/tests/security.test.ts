import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app";

describe("Lab 07 Security Regression Tests", () => {
  it("sets security headers and hides X-Powered-By", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBe("DENY");
    expect(res.headers["referrer-policy"]).toBe("no-referrer");
  });

  it("restricts CORS Access-Control-Allow-Origin to configured origin (no wildcard)", async () => {
    const res = await request(app)
      .get("/api/health")
      .set("Origin", "http://localhost:5173");
    expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(res.headers["access-control-allow-origin"]).not.toBe("*");
  });

  it("rejects tampered or malformed Bearer tokens with 401", async () => {
    const res = await request(app)
      .get("/api/posts")
      .set("Authorization", "Bearer tampered.jwt.token");
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid or expired/i);
  });

  it("returns 400 without leaking stack traces on malformed JSON", async () => {
    const res = await request(app)
      .post("/api/posts")
      .set("Content-Type", "application/json")
      .send("{bad-json");
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: "Invalid JSON payload",
      requestId: expect.any(String)
    });
    expect(JSON.stringify(res.body)).not.toMatch(/at\s+\w+/);
  });
});
