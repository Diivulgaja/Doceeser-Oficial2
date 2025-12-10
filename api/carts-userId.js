import { MongoClient } from "mongodb";

let cachedClient = null;
async function getClient() {
  if (cachedClient) return cachedClient;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  const client = new MongoClient(uri, { useNewUrlParser: true, useUnifiedTopology: true });
  await client.connect();
  cachedClient = client;
  return client;
}

export default async function handler(req, res) {
  const { userId } = req.query;
  if (!userId) return res.status(400).json({ error: "Missing userId" });
  const client = await getClient();
  const db = client.db();
  const col = db.collection("carts");

  try {
    if (req.method === "GET") {
      const cart = await col.findOne({ userId });
      return res.status(200).json(cart || { userId, items: [] });
    }

    if (req.method === "PUT" || req.method === "POST") {
      const payload = req.body || {};
      payload.userId = userId;
      payload.updatedAt = new Date();
      await col.updateOne({ userId }, { $set: payload }, { upsert: true });
      const cart = await col.findOne({ userId });
      return res.status(200).json(cart);
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
}
