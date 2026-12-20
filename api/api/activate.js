
import redis from "./_redis.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      ok: false,
      message: "Method not allowed"
    });
  }

  try {
    const { key, device } = req.body || {};

    if (!key || !device) {
      return res.status(400).json({
        ok: false,
        message: "Key dan Device ID wajib diisi"
      });
    }

    const raw = await redis(["GET", `marfin:key:${key}`]);

    if (!raw) {
      return res.status(404).json({
        ok: false,
        message: "Key tidak ditemukan"
      });
    }

    const license = JSON.parse(raw);

    if (license.status !== "active") {
      return res.status(403).json({
        ok: false,
        message: "Key diblokir"
      });
    }

    if (
      license.expiresAt &&
      Date.now() > license.expiresAt
    ) {
      return res.status(403).json({
        ok: false,
        message: "Masa aktif key sudah habis"
      });
    }

    const usersKey = `marfin:users:${key}`;
    const users = await redis(["SMEMBERS", usersKey]) || [];

    if (!users.includes(device) && users.length >= license.maxUsers) {
      return res.status(403).json({
        ok: false,
        message: "Batas pengguna key sudah penuh"
      });
    }

    if (!users.includes(device)) {
      await redis(["SADD", usersKey, device]);
    }

    return res.status(200).json({
      ok: true,
      message: "Aktivasi MARFIN NEXUS berhasil",
      expiresAt: license.expiresAt || null,
      users: users.length + (users.includes(device) ? 0 : 1),
      maxUsers: license.maxUsers
    });

  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Kesalahan server"
    });
  }
}
