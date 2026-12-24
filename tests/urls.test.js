const request = require("supertest");
const mongoose = require("mongoose");

jest.mock("../utils/urlCache", () => ({
  getCachedUrl: jest.fn().mockResolvedValue(null),
  cacheUrl: jest.fn().mockResolvedValue(),
}));

const app = require("../app");
const Url = require("../models/url.model");
const Click = require("../models/click.model");

const clearData = () => Promise.all([Url.deleteMany({}), Click.deleteMany({})]);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

beforeAll(async () => {
  const uri = process.env.MONGO_URI_TEST;
  if (!uri || uri === process.env.MONGO_URI) {
    throw new Error("Set MONGO_URI_TEST to a separate test database");
  }
  await mongoose.connect(uri);
  await clearData();
}, 20000);

afterAll(async () => {
  await wait(500);
  if (mongoose.connection.readyState === 1) {
    await clearData();
    await mongoose.disconnect();
  }
});

const shorten = (body) => request(app).post("/shorten").send(body);

describe("URL routes", () => {
  it("creates a short link and redirects to it", async () => {
    const created = await shorten({ originalUrl: "https://example.com" });
    expect(created.status).toBe(201);

    const code = created.body.shortUrl.split("/").pop();
    const res = await request(app).get(`/${code}`);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("https://example.com");

    await wait(500);
    const stats = await request(app).get(`/stats/${code}`);
    expect(stats.body.clicks).toBe(1);
  });

  it("rejects a duplicate alias", async () => {
    const body = { originalUrl: "https://example.com", customAlias: "myalias" };
    expect((await shorten(body)).status).toBe(201);
    expect((await shorten(body)).status).toBe(409);
  });

  it("rejects a reserved alias and a bad expiry", async () => {
    const originalUrl = "https://example.com";
    expect((await shorten({ originalUrl, customAlias: "health" })).status).toBe(400);
    expect((await shorten({ originalUrl, expiresInMinutes: 0 })).status).toBe(400);
  });

  it("returns 404 for an unknown code", async () => {
    const res = await request(app).get("/nope123");
    expect(res.status).toBe(404);
  });

  it("returns 410 for an expired link", async () => {
    await Url.create({
      originalUrl: "https://example.com",
      shortCode: "oldlink",
      expiresAt: new Date(Date.now() - 1000),
    });
    const res = await request(app).get("/oldlink");
    expect(res.status).toBe(410);
  });
});