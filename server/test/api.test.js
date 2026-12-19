import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { PrismaClient } from "@prisma/client";
import { createApp } from "../src/app.js";

const databaseUrl = process.env.TEST_DATABASE_URL;
const secret = randomUUID() + randomUUID();

async function start() {
  const prisma = new PrismaClient({ datasourceUrl: databaseUrl });
  const server = createApp(prisma, secret).listen(0, "127.0.0.1");
  await once(server, "listening");
  return {
    prisma,
    async request(path, method = "GET", body, token) {
      const response = await fetch("http://127.0.0.1:" + server.address().port + path, {
        method,
        headers: {
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, ...await response.json() };
    },
    async close() {
      await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
      await prisma.$disconnect();
    },
  };
}

test("accounts isolate lifts and PostgreSQL preserves edits and empty logs across backend restarts", {
  skip: !databaseUrl && "Set TEST_DATABASE_URL to an isolated migrated PostgreSQL database.",
}, async () => {
  let api = await start();
  const password = randomUUID() + "aA!";
  const first = { email: randomUUID() + "@example.com", password };
  const second = { email: randomUUID() + "@example.com", password };
  const lift = { exercise: "squat", weightKg: 130, sets: 3, reps: 3, date: "2026-01-01", notes: "Integration check" };
  try {
    assert.equal((await api.request("/auth/register", "POST", { email: "invalid", password })).status, 400);
    const register = await api.request("/auth/register", "POST", first);
    assert.equal(register.status, 201);
    assert.deepEqual(Object.keys(register.data.user).sort(), ["email", "id"]);
    assert.equal((await api.request("/auth/register", "POST", { ...first, email: first.email.toUpperCase() })).status, 409);
    assert.equal((await api.request("/auth/register", "POST", second)).status, 201);
    assert.equal((await api.request("/auth/login", "POST", { ...first, password: "incorrect" })).status, 401);
    const loginA = await api.request("/auth/login", "POST", first);
    const loginB = await api.request("/auth/login", "POST", second);
    assert.equal(loginA.status, 200);
    assert.equal(loginB.status, 200);
    assert.deepEqual(Object.keys(loginA.data.user).sort(), ["email", "id"]);
    const tokenA = loginA.data.token;
    const tokenB = loginB.data.token;
    assert.equal((await api.request("/lifts")).status, 401);
    assert.equal((await api.request("/lifts", "GET", undefined, "invalid-token")).status, 401);
    assert.deepEqual((await api.request("/lifts", "GET", undefined, tokenA)).data, []);
    assert.equal((await api.request("/lifts", "POST", { ...lift, weightKg: -1 }, tokenA)).status, 400);
    assert.equal((await api.request("/lifts", "POST", { ...lift, userId: loginB.data.user.id }, tokenA)).status, 400);
    const created = await api.request("/lifts", "POST", lift, tokenA);
    assert.equal(created.status, 201);
    const path = "/lifts/" + created.data.id;
    assert.equal((await api.request(path, "GET", undefined, tokenA)).data.date, lift.date);
    assert.deepEqual((await api.request("/lifts", "GET", undefined, tokenB)).data, []);
    assert.equal((await api.request(path, "GET", undefined, tokenB)).status, 404);
    assert.equal((await api.request(path, "PUT", { ...lift, weightKg: 1 }, tokenB)).status, 404);
    assert.equal((await api.request(path, "DELETE", undefined, tokenB)).status, 404);
    const edited = await api.request(path, "PUT", { ...lift, weightKg: 132.5 }, tokenA);
    assert.equal(edited.status, 200);
    assert.equal(edited.data.weightKg, 132.5);
    await api.close();
    api = await start();
    assert.equal((await api.request(path, "GET", undefined, tokenA)).data.weightKg, 132.5);
    assert.equal((await api.request(path, "DELETE", undefined, tokenA)).status, 200);
    await api.close();
    api = await start();
    assert.deepEqual((await api.request("/lifts", "GET", undefined, tokenA)).data, []);
    assert.equal((await api.request(path, "GET", undefined, tokenA)).status, 404);
  } finally {
    try {
      await api.prisma.user.deleteMany({ where: { email: { in: [first.email, second.email] } } });
    } finally {
      await api.close();
    }
  }
});
