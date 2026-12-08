import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { mongoUri } from "../config/env.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const evidence = new URL("../../evidence/", import.meta.url);
const database = "swiftparcel_test_" + randomUUID().replaceAll("-", "");
const uri = new URL(mongoUri);
uri.pathname = "/" + database;
const password = randomBytes(16).toString("hex");
const env = { ...process.env, MONGO_URI: uri.href, PORT: "0", SEED_AGENT_PASSWORD: password, SEED_CUSTOMER_PASSWORD: password };
const passed = [], samples = [], consoleLines = [];
let child, base, booking, invalid, consoleDone = false;
function check(label, condition) {
  assert.ok(condition, label);
  passed.push(label);
  console.log("PASS", label);
}
async function request(method, path, body, token) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;
  const start = performance.now();
  const response = await fetch(base + path, { method, headers, body: JSON.stringify(body) });
  const json = await response.json();
  const ms = +(performance.now() - start).toFixed(3);
  assert.ok(!/"password"\s*:|\$2[aby]\$\d\d\$/.test(JSON.stringify(json)), "Credential data appeared in response");
  return { status: response.status, json, data: json.data, ms, cache: response.headers.get("x-cache") };
}
try {
  await mkdir(evidence, { recursive: true });
  const seed = spawnSync(process.execPath, ["scripts/seed.js"], { cwd: root, env, encoding: "utf8" });
  assert.equal(seed.status, 0, seed.stderr);
  child = spawn(process.execPath, ["server.js"], { cwd: root, env, stdio: ["ignore", "pipe", "pipe", "ipc"] });
  child.stdout.on("data", data => consoleLines.push(data.toString()));
  child.stderr.on("data", data => consoleLines.push(data.toString()));
  const [address] = await Promise.race([
    once(child, "message"),
    once(child, "exit").then(() => { throw new Error("Test server exited before startup."); }),
    new Promise((_, reject) => { setTimeout(() => reject(new Error("Test startup timed out.")), 15000).unref(); })
  ]);
  base = "http://127.0.0.1:" + address.port + "/api/v1";
  const account = { name: "Test Customer", email: " owner@swiftparcel.test ", password, role: "agent" };
  const reg = await request("POST", "/auth/register", account);
  check("Registration 201, normalized email, public role fixed to customer", reg.status === 201 && reg.data.role === "customer" && reg.data.email === "owner@swiftparcel.test");
  invalid = await request("POST", "/auth/register", account);
  check("Duplicate registration returns 409", invalid.status === 409);
  const auth = await request("POST", "/auth/login", { email: "OWNER@SWIFTPARCEL.TEST", password });
  check("Correct login returns customer and token", auth.status === 200 && auth.data.customer._id === reg.data._id && auth.data.token);
  const token = auth.data.token;
  const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url"));
  check("JWT contains identity, customer role and a one-hour expiry", claims.id === reg.data._id && claims.role === "customer" && claims.exp - claims.iat === 3600);
  check("Invalid credentials return 401", (await request("POST", "/auth/login", { email: account.email, password: "incorrect" })).status === 401);
  check("Missing token returns 401", (await request("GET", "/parcels/my")).status === 401);
  check("Invalid token returns 401", (await request("GET", "/parcels/my", undefined, "invalid")).status === 401);
  const agent = (await request("POST", "/auth/login", { email: "agent@swiftparcel.test", password })).data.token;
  const other = (await request("POST", "/auth/login", { email: "customer@swiftparcel.test", password })).data.token;
  const hubs = (await request("GET", "/hubs")).data;
  const origin = hubs.find(h => h.isOperational)._id, closed = hubs.find(h => !h.isOperational)._id;
  const patchHub = (id, body, bearer = agent) => request("PATCH", "/hubs/" + id, body, bearer);
  check("Customer barred from hub administration (403)", (await patchHub(origin, {}, token)).status === 403);
  const payload = { originHubId: origin, destinationCity: "Rajkot", weightKg: 2, serviceType: "express" };
  const book = (data, bearer = token) => request("POST", "/parcels", data, bearer);
  for (const [field, value] of [["weightKg", 0], ["weightKg", 31], ["weightKg","2"], ["destinationCity", " "], ["serviceType", "air"], ["originHubId", "bad-id"]]) {
    const response = await book({ ...payload, [field]: value });
    check("Invalid " + field + " (" + JSON.stringify(value) + ") yields structured 400", response.status === 400 && response.json.errors[field]);
  }
  check("Closed hub rejected (400)", (await book({ ...payload, originHubId: closed })).status === 400);
  check("Missing hub rejected (400)", (await book({ ...payload, originHubId: new mongoose.Types.ObjectId().toString() })).status === 400);
  booking = await book({ ...payload, charge: 1, customerId: "someone", trackingId: "forged", status: "delivered" });
  check("2 kg express costs 135 and returns 201", booking.status === 201 && booking.data.charge === 135);
  check("Server assigns owner, booked status and tracking ID", booking.data.customerId === reg.data._id && booking.data.status === "booked" && /^SP[0-9A-F]+$/.test(booking.data.trackingId));
  check("Booking response received before two-second notification", booking.ms < 2000 && !consoleLines.join("").includes("[NOTIFY] done"));
  const second = await book({ ...payload, serviceType: "standard" });
  await book(payload, other);
  const mine = await request("GET", "/parcels/my", undefined, token);
  check("My parcels contain only own documents", mine.status === 200 && mine.data.length === 2 && mine.data.every(p => p.customerId === reg.data._id));
  check("Populated origin hub includes name and city", mine.data.every(p => p.originHubId._id === origin && p.originHubId.name && p.originHubId.city));
  check("Newest first and independent tracking IDs", mine.data[0]._id === second.data._id && mine.data[0].createdAt >= mine.data[1].createdAt && second.data.trackingId !== booking.data.trackingId);
  const cancel = (id, bearer) => request("PATCH", "/parcels/" + id + "/cancel", undefined, bearer);
  const status = (id, next, bearer = agent) => request("PATCH", "/parcels/" + id + "/status", { status: next }, bearer);
  check("Non-owner cannot cancel (403)", (await cancel(second.data._id, other)).status === 403);
  check("Owner cancels booked parcel", (await cancel(second.data._id, token)).data.status === "cancelled");
  check("Repeated cancellation returns 400", (await cancel(second.data._id, token)).status === 400);
  check("Cancelled parcel cannot progress", (await status(second.data._id, "in-transit")).status === 400);
  const id = booking.data._id;
  check("Customer barred from parcel status route", (await status(id, "in-transit", token)).status === 403);
  check("Agent cannot book parcels", (await book(payload, agent)).status === 403);
  check("Skipped status rejected", (await status(id, "out-for-delivery")).status === 400);
  const race = await Promise.all([status(id, "in-transit"), status(id, "in-transit")]);
  check("Concurrent next-step requests allow one update", race.map(r => r.status).sort().join() === "200,400");
  check("Cancellation blocked in transit", (await cancel(id, token)).status === 400);
  check("Next step works with tracking ID", (await status(booking.data.trackingId, "out-for-delivery")).data.status === "out-for-delivery");
  check("Backward status rejected", (await status(id, "in-transit")).status === 400);
  check("Agent completes delivery", (await status(id, "delivered")).data.status === "delivered");
  check("Delivered parcel cannot progress", (await status(id, "delivered")).status === 400);
  check("Bad ObjectId returns 400", (await cancel("invalid-id", token)).status === 400);
  check("Missing parcel returns 404", (await cancel(new mongoose.Types.ObjectId(), token)).status === 404);
  check("Unknown API route returns 404", (await request("GET", "/unknown")).status === 404);
  for (let trial = 1; trial <= 3; trial++) {
    const updated = await patchHub(origin, {});
    const miss = await request("GET", "/hubs"), hit = await request("GET", "/hubs");
    check("Trial " + trial + " invalidates and returns MISS then HIT with updated hub", updated.status === 200 && miss.cache === "MISS" && hit.cache === "HIT" && [miss,hit].every(r => r.data.find(h => h._id === origin).isOperational === updated.data.isOperational));
    samples.push({ trial, missMs: miss.ms, hitMs: hit.ms, missHeader: miss.cache, hitHeader: hit.cache });
  }
  for (let attempt = 0; attempt < 40; attempt++) {
    if (consoleLines.join("").split("\n").some(line => line.includes("[NOTIFY] done") && line.includes(booking.data.trackingId))) { consoleDone = true; break; }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  const logs = consoleLines.join("");
  const start = logs.indexOf(booking.data.trackingId);
  check("Actual server log orders POST 201 before notification completion", consoleDone && start >= 0 && logs.indexOf("[POST] [/api/v1/parcels] [201]", start) < logs.indexOf("[NOTIFY] done", start) && logs.indexOf("[POST] [/api/v1/parcels] [201]", start) !== -1);
  check("No tested response exposed password fields or bcrypt hashes", true);
  const mean = key => +(samples.reduce((sum, r) => sum + r[key], 0) / samples.length).toFixed(3);
  await writeFile(new URL("api-results.json", evidence), JSON.stringify({ timeUTC: new Date().toISOString(), passed, booking: { status: booking.status, ms: booking.ms, body: booking.json }, duplicate: { status: invalid.status, body: invalid.json }, cache: samples, average: { missMs: mean("missMs"), hitMs: mean("hitMs") } }, null, 2) + "\n");
  await writeFile(new URL("server-console.txt", evidence), logs);
  console.log(passed.length + " checks passed. Actual measurements saved in evidence/.");
} catch (error) {
  console.error("FAIL", error.message); process.exitCode = 1;
} finally {
  if (child && child.exitCode === null && !child.killed) { const exited = once(child, "exit"); child.kill(); await exited; }
  await mongoose.connect(uri.href, { serverSelectionTimeoutMS: 5000 });
  if (mongoose.connection.name === database) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}
