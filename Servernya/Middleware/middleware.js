const { ObjectId } = require('mongodb');
const { API_KEY } = require('../Config/env.js');
const { getDb } = require('../Config/db.js');
const { buatError } = require('../Utils/menu.js');
const { safeEqual, verifyTokenString } = require('../Utils/token.js');

/**
 * Memvalidasi header x-api-key pada setiap request (REST & GraphQL).
 * Mengembalikan 401 apabila tidak disertakan atau tidak valid.
 */
function verifyApiKey(req) {
    const rawKey = req.headers['x-api-key'];
    const apiKey = Array.isArray(rawKey) ? rawKey[0] : rawKey;

    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim() === '') {
        throw buatError(401, 'API key tidak disertakan. Kirim melalui header x-api-key');
    }

    if (!safeEqual(apiKey.trim(), API_KEY)) {
        throw buatError(401, 'API key tidak valid');
    }

    return true;
}

/**
 * Mengekstrak dan memverifikasi Bearer token jika header Authorization dikirim.
 * Mengembalikan null apabila header Authorization tidak ada; melempar 401 jika format/token salah.
 */
async function extractUser(req) {
    if (req.user) return req.user;

    const authHeader = req.headers['authorization'] || req.headers.authorization;
    if (!authHeader) {
        return null;
    }

    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
        throw buatError(401, 'Format token harus Authorization: Bearer <token>');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        throw buatError(401, 'Token tidak ditemukan pada header Authorization');
    }

    const decoded = verifyTokenString(token);
    const usersCol = getDb().collection('Users');

    const orConditions = [];
    if (decoded.username) {
        orConditions.push({ username: decoded.username });
    }
    if (decoded.sub !== undefined && decoded.sub !== null) {
        const numSub = Number(decoded.sub);
        if (Number.isInteger(numSub)) {
            orConditions.push({ id: numSub });
        }
        if (ObjectId.isValid(String(decoded.sub))) {
            orConditions.push({ _id: new ObjectId(String(decoded.sub)) });
        }
    }

    const existingUser = orConditions.length > 0 ? await usersCol.findOne({ $or: orConditions }) : null;

    if (!existingUser) {
        throw buatError(401, 'Token tidak valid: Pengguna tidak terdaftar');
    }

    req.user = {
        id: existingUser.id ?? existingUser._id.toString(),
        _id: existingUser._id,
        username: existingUser.username,
        role: existingUser.role || 'mahasiswa',
        fullName: existingUser.fullName || existingUser.username
    };

    return req.user;
}

/**
 * Mewajibkan pengguna sudah terautentikasi (mengembalikan 401 jika belum login).
 */
function requireAuth(user) {
    if (!user) {
        throw buatError(401, 'Autentikasi dibutuhkan. Silakan login untuk mendapatkan Bearer token.');
    }
    return user;
}

/**
 * Memeriksa hak akses berdasarkan role (401 jika belum login, 403 jika role tidak berhak).
 */
function requireRole(user, allowedRoles) {
    requireAuth(user);
    if (!allowedRoles.includes(user.role)) {
        throw buatError(403, `Akses ditolak: Role '${user.role}' tidak memiliki izin untuk operasi ini`);
    }
    return user;
}

module.exports = {
    verifyApiKey,
    extractUser,
    requireAuth,
    requireRole
};
