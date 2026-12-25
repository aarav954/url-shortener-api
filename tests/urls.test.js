const request = require("supertest");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

jest.mock("../utils/urlCache", () => ({
  getCachedUrl: jest.fn().mockResolvedValue(null),
  cacheUrl: jest.fn().mockResolvedValue(),
  deleteCachedUrl: jest.fn().mockResolvedValue(),
}));

const app = require("../app");
const Url = require("../models/url.model");
const Click = require("../models/click.model");
const User = require("../models/user.model");

const clearData = () =>
  Promise.all([Url.deleteMany({}), Click.deleteMany({}), User.deleteMany({})]);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const makeAuth = () =>
  `Bearer ${jwt.sign({ id: new mongoose.Types.ObjectId() }, process.env.JWT_SECRET)}`;

const owner = makeAuth();
const stranger = makeAuth();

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

const shorten = (body) =>
  request(app).post("/shorten").set("Authorization", owner).send(body);

describe("URL routes", () => {
  it("creates a short link and redirects to it", async () => {
    const created = await shorten({ originalUrl: "https://example.com" });
    expect(created.status).toBe(201);

    const code = created.body.shortUrl.split("/").pop();
    const res = await request(app).get(`/${code}`);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("https://example.com");

    await wait(500);
    const stats = await request(app).get(`/stats/${code}`).set("Authorization", owner);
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

  it("returns analytics for a clicked link", async () => {
    const created = await shorten({
      originalUrl: "https://example.org",
      customAlias: "stats-demo",
    });
    expect(created.status).toBe(201);

    await request(app).get("/stats-demo");
    await wait(500);

    const res = await request(app).get("/analytics/stats-demo").set("Authorization", owner);
    expect(res.status).toBe(200);
    expect(res.body.totalClicks).toBe(1);
  });

  it("lets only the owner see and delete a link", async () => {
    await shorten({ originalUrl: "https://example.net", customAlias: "mine" });

    expect((await request(app).get("/stats/mine")).status).toBe(401);
    expect((await request(app).get("/stats/mine").set("Authorization", stranger)).status).toBe(404);
    expect((await request(app).delete("/links/mine").set("Authorization", stranger)).status).toBe(404);
    expect((await request(app).delete("/links/mine").set("Authorization", owner)).status).toBe(200);
    expect((await request(app).get("/mine")).status).toBe(404);
  });

  it("signs up and logs in a user", async () => {
    const body = { email: "jest@example.com", password: "password123" };
    expect((await request(app).post("/auth/signup").send(body)).status).toBe(201);

    const res = await request(app).post("/auth/login").send(body);
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });
});