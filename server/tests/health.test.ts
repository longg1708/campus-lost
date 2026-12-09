import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app";

describe("Lab 09 Operations: Health check & Request ID logging", () => {
  it("GET /health checks DB connectivity and returns status ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", db: "ok" });
    expect(res.headers["x-request-id"]).toEqual(expect.any(String));
  });

  it("GET /api/health returns status ok and db ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", db: "ok" });
  });
});
