const request = require("supertest");
const app = require("../app");

describe("basic routes", () => {
  it("returns ok from /health", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("returns the running message from /", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("URL shortener API is running");
  });
});