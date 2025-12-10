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
  const { id } = req.query;
  if (!id) return res.status(400).json({ error: "Missing id" });
  const client = await getClient();
  const db = client.db();
  const col = db.collection("doceeser_pedidos");

  try {
    if (req.method === "GET") {
      const objId = ObjectId.isValid(id) ? new ObjectId(id) : id;
      const doc = await col.findOne({ _id: objId });
      if (!doc) return res.status(404).json({ error: "Not found" });
      return res.status(200).json(doc);
    }

    if (req.method === "PUT") {
      const updates = req.body;
      if (updates._id) delete updates._id;
      if (updates.createdAt) delete updates.createdAt;
      updates.updatedAt = new Date();
      const objId = ObjectId.isValid(id) ? new ObjectId(id) : id;
      await col.updateOne({ _id: objId }, { $set: updates });
      const doc = await col.findOne({ _id: objId });
      return res.status(200).json(doc);
    }

    if (req.method === "DELETE") {
      const objId = ObjectId.isValid(id) ? new ObjectId(id) : id;
      await col.deleteOne({ _id: objId });
      return res.status(204).end();
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
}
