const { MongoClient, ObjectId } = require("mongodb");
const { randomBytes, scryptSync, timingSafeEqual, createHmac } = require("node:crypto");

const COOKIE = "bn_session";
const WEEK = 7 * 24 * 60 * 60;
const MAX_DESIGN_BYTES = 3 * 1024 * 1024;
let cached = globalThis.__banglaNotepadMongo;

async function database() {
  if (cached) return cached;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not configured");
  const client = new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "bangla_notepad");
  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("designs").createIndex({ ownerId: 1, updatedAt: -1 }),
  ]);
  cached = { client, db };
  globalThis.__banglaNotepadMongo = cached;
  return cached;
}

function send(res, status, data, headers = {}) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
  res.end(JSON.stringify(data));
}
function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  return {};
}
function sign(payload) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must contain at least 32 characters");
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", secret).update(encoded).digest("base64url");
  return encoded + "." + sig;
}
function verify(token) {
  try {
    const [encoded, signature] = String(token || "").split(".");
    const secret = process.env.SESSION_SECRET;
    if (!encoded || !signature || !secret) return null;
    const expected = createHmac("sha256", secret).update(encoded).digest();
    const actual = Buffer.from(signature, "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    return payload.exp > Date.now() / 1000 ? payload : null;
  } catch { return null; }
}
function cookie(req, res, token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader("Set-Cookie", token
    ? COOKIE + "=" + token + "; HttpOnly; SameSite=Lax; Path=/; Max-Age=" + WEEK + secure
    : COOKIE + "=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0" + secure);
}
function sessionFrom(req) {
  const raw = req.headers.cookie || "";
  const found = raw.split(";").map(v => v.trim()).find(v => v.startsWith(COOKIE + "="));
  return verify(found ? decodeURIComponent(found.slice(COOKIE.length + 1)) : "");
}
function hashPassword(password, salt = randomBytes(16).toString("hex")) {
  return "scrypt$" + salt + "$" + scryptSync(password, salt, 64).toString("hex");
}
function passwordMatches(password, stored) {
  const [scheme, salt, hash] = String(stored).split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
function safeUser(user) {
  return { id: String(user._id), name: user.name, email: user.email, createdAt: user.createdAt };
}
function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
}
function routePath(req) {
  return new URL(req.url, "https://app.invalid").pathname.replace(/\/+$/, "") || "/";
}

module.exports = async function handler(req, res) {
  try {
    const path = routePath(req);
    const method = req.method || "GET";
    const { db } = await database();
    const users = db.collection("users");
    const designs = db.collection("designs");

    if (path === "/api/auth/register" && method === "POST") {
      const { name, email, password } = body(req);
      const cleanEmail = String(email || "").trim().toLowerCase();
      const cleanName = String(name || "").trim();
      if (cleanName.length < 2 || cleanName.length > 60 || !validEmail(cleanEmail) ||
          typeof password !== "string" || password.length < 10 || password.length > 128) {
        return send(res, 400, { error: "নাম, সঠিক ইমেইল এবং কমপক্ষে ১০ অক্ষরের পাসওয়ার্ড দিন।" });
      }
      const exists = await users.findOne({ email: cleanEmail }, { projection: { _id: 1 } });
      if (exists) return send(res, 409, { error: "এই ইমেইলে ইতিমধ্যে অ্যাকাউন্ট আছে।" });
      const user = { name: cleanName, email: cleanEmail, passwordHash: hashPassword(password), createdAt: new Date() };
      try { const result = await users.insertOne(user); user._id = result.insertedId; }
      catch (error) { if (error && error.code === 11000) return send(res, 409, { error: "এই ইমেইলে ইতিমধ্যে অ্যাকাউন্ট আছে।" }); throw error; }
      const token = sign({ sub: String(user._id), exp: Math.floor(Date.now() / 1000) + WEEK });
      cookie(req, res, token);
      return send(res, 201, { user: safeUser(user) });
    }

    if (path === "/api/auth/login" && method === "POST") {
      const { email, password } = body(req);
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (!validEmail(cleanEmail) || typeof password !== "string" || password.length > 128)
        return send(res, 400, { error: "ইমেইল ও পাসওয়ার্ড সঠিকভাবে দিন।" });
      const user = await users.findOne({ email: cleanEmail });
      if (!user || !passwordMatches(password, user.passwordHash))
        return send(res, 401, { error: "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।" });
      cookie(req, res, sign({ sub: String(user._id), exp: Math.floor(Date.now() / 1000) + WEEK }));
      return send(res, 200, { user: safeUser(user) });
    }

    if (path === "/api/auth/logout" && method === "POST") {
      cookie(req, res, "");
      return send(res, 200, { ok: true });
    }

    if (path === "/api/auth/me" && method === "GET") {
      const session = sessionFrom(req);
      if (!session) return send(res, 401, { error: "লগইন করা নেই।" });
      const user = await users.findOne({ _id: new ObjectId(session.sub) });
      if (!user) return send(res, 401, { error: "অ্যাকাউন্ট পাওয়া যায়নি।" });
      return send(res, 200, { user: safeUser(user) });
    }

    const session = sessionFrom(req);
    if (!session) return send(res, 401, { error: "ডিজাইন সংরক্ষণ করতে আগে লগইন করুন।" });
    if (!ObjectId.isValid(session.sub)) return send(res, 401, { error: "সেশনটি সঠিক নয়।" });
    const ownerId = new ObjectId(session.sub);
    const user = await users.findOne({ _id: ownerId }, { projection: { _id: 1 } });
    if (!user) return send(res, 401, { error: "অ্যাকাউন্ট পাওয়া যায়নি।" });

    if (path === "/api/designs" && method === "GET") {
      const rows = await designs.find({ ownerId }, { projection: { name: 1, updatedAt: 1, createdAt: 1 } })
        .sort({ updatedAt: -1 }).limit(50).toArray();
      return send(res, 200, { designs: rows.map(d => ({ id: String(d._id), name: d.name, updatedAt: d.updatedAt, createdAt: d.createdAt })) });
    }

    if (path === "/api/designs" && method === "POST") {
      const { id, name, settings, photoDataUrl } = body(req);
      const cleanName = String(name || "").trim().slice(0, 80);
      if (!cleanName || !settings || typeof settings !== "object" || Array.isArray(settings))
        return send(res, 400, { error: "ডিজাইনের নাম ও সেটিংস প্রয়োজন।" });
      if (photoDataUrl != null && (typeof photoDataUrl !== "string" ||
          !/^data:image\/(png|jpeg|webp);base64,/.test(photoDataUrl) ||
          Buffer.byteLength(photoDataUrl, "utf8") > MAX_DESIGN_BYTES * 1.4))
        return send(res, 413, { error: "ছবিটি ৩ MB-এর বেশি। ছোট ছবি দিয়ে আবার চেষ্টা করুন।" });
      const now = new Date();
      const doc = { ownerId, name: cleanName, settings, photoDataUrl: photoDataUrl || null, updatedAt: now };
      if (id && ObjectId.isValid(id)) {
        const result = await designs.findOneAndUpdate({ _id: new ObjectId(id), ownerId }, { $set: doc }, { returnDocument: "after", includeResultMetadata: false });
        if (!result) return send(res, 404, { error: "ডিজাইনটি পাওয়া যায়নি।" });
        return send(res, 200, { design: { id: String(result._id), name: result.name, updatedAt: result.updatedAt } });
      }
      doc.createdAt = now;
      const result = await designs.insertOne(doc);
      return send(res, 201, { design: { id: String(result.insertedId), name: cleanName, updatedAt: now } });
    }

    const match = path.match(/^\/api\/designs\/([a-f\d]{24})$/i);
    if (match && method === "GET") {
      const design = await designs.findOne({ _id: new ObjectId(match[1]), ownerId });
      if (!design) return send(res, 404, { error: "ডিজাইনটি পাওয়া যায়নি।" });
      return send(res, 200, { design: { id: String(design._id), name: design.name, settings: design.settings, photoDataUrl: design.photoDataUrl || null, updatedAt: design.updatedAt } });
    }
    if (match && method === "DELETE") {
      const result = await designs.deleteOne({ _id: new ObjectId(match[1]), ownerId });
      return send(res, result.deletedCount ? 200 : 404, result.deletedCount ? { ok: true } : { error: "ডিজাইনটি পাওয়া যায়নি।" });
    }
    return send(res, 404, { error: "এই API রুটটি পাওয়া যায়নি।" });
  } catch (error) {
    console.error("Bangla Notepad API:", error && error.message);
    return send(res, 500, { error: "সার্ভারে সমস্যা হয়েছে। Environment Variables ও MongoDB সংযোগ পরীক্ষা করুন।" });
  }
};
