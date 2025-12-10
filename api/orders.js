import { MongoClient, ObjectId } from "mongodb";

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
  const client = await getClient();
  const db = client.db();
  const col = db.collection("doceeser_pedidos");

  try {
    if (req.method === "GET") {
      const filter = {};
      if (req.query.status) filter.status = req.query.status;
      const docs = await col.find(filter).sort({ createdAt: -1 }).limit(200).toArray();
      return res.status(200).json(docs);
    }

    if (req.method === "POST") {
      const payload = req.body;
      payload.createdAt = new Date();
      payload.status = payload.status || "novo";
      const result = await col.insertOne(payload);
      const created = await col.findOne({ _id: result.insertedId });
      return res.status(201).json(created);
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
}
