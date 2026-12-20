
import redis from "../_redis.js";
import crypto from "node:crypto";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }

  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!process.env.ADMIN_TOKEN || token !== process.env.ADMIN_TOKEN) {
    return res.status(401).json({ ok: false, message: "Akses admin ditolak" });
  }

  try {
    const { days, maxUsers } = req.body || {};

    if (
      !(days === "permanent" || (Number.isInteger(days) && days >= 1 && days <= 25)) ||
      !Number.isInteger(maxUsers) ||
      maxUsers < 1 ||
      maxUsers > 999
    ) {
      return res.status(400).json({ ok: false, message: "Durasi atau jumlah pengguna tidak valid" });
    }

    const key = "MARFIN-" + crypto.randomBytes(10).toString("hex").toUpperCase();
    const expiresAt = days === "permanent"
      ? null
      : Date.now() + days * 86400000;

    const license = {
      key,
      days,
      maxUsers,
      expiresAt,
      status: "active",
      createdAt: Date.now()
    };

    await redis(["SET", `marfin:key:${key}`, JSON.stringify(license)]);

    return res.status(201).json({
      ok: true,
      message: "Key berhasil dibuat",
      license
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: "Gagal membuat key" });
  }
}
