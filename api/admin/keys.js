
import redis from "../_redis.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }

  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!process.env.ADMIN_TOKEN || token !== process.env.ADMIN_TOKEN) {
    return res.status(401).json({ ok: false, message: "Akses admin ditolak" });
  }

  try {
    const keys = await redis(["KEYS", "marfin:key:*"]);
    const licenses = [];

    for (const redisKey of keys || []) {
      const raw = await redis(["GET", redisKey]);
      if (raw) {
        const license = JSON.parse(raw);
        const users = await redis(["SMEMBERS", `marfin:users:${license.key}`]) || [];
        licenses.push({ ...license, currentUsers: users.length });
      }
    }

    return res.status(200).json({ ok: true, licenses });
  } catch (error) {
    return res.status(500).json({ ok: false, message: "Gagal mengambil daftar key" });
  }
}
