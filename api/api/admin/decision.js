
import redis from "../_redis.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }

  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!process.env.ADMIN_TOKEN || token !== process.env.ADMIN_TOKEN) {
    return res.status(401).json({ ok: false, message: "Akses admin ditolak" });
  }

  try {
    const { key, action } = req.body || {};

    if (!key || !["block", "unblock", "delete", "reset"].includes(action)) {
      return res.status(400).json({ ok: false, message: "Permintaan tidak valid" });
    }

    const redisKey = `marfin:key:${key}`;
    const raw = await redis(["GET", redisKey]);

    if (!raw) {
      return res.status(404).json({ ok: false, message: "Key tidak ditemukan" });
    }

    if (action === "delete") {
      await redis(["DEL", redisKey, `marfin:users:${key}`]);
    } else if (action === "reset") {
      await redis(["DEL", `marfin:users:${key}`]);
    } else {
      const license = JSON.parse(raw);
      license.status = action === "block" ? "blocked" : "active";
      await redis(["SET", redisKey, JSON.stringify(license)]);
    }

    return res.status(200).json({
      ok: true,
      message: "Perubahan berhasil disimpan"
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: "Kesalahan server" });
  }
}
