const crypto = require('crypto');
const { SECRET_KEY, TOKEN_EXPIRES_IN } = require('../Config/env.js');
const { buatError } = require('./menu.js');

/**
 * Perbandingan string dengan waktu konstan untuk mencegah timing attack.
 */
function safeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string') return false;
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Membuat salt acak dan hash password menggunakan crypto.scryptSync.
 */
function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = crypto.scryptSync(password, salt, 32).toString('hex');
    return { salt, passwordHash };
}

/**
 * Memverifikasi password plaintext terhadap hash & salt tersimpan.
 */
function verifyPassword(password, user) {
    if (!user || !user.salt || !user.passwordHash) return false;
    const computedHash = crypto.scryptSync(password, user.salt, 32).toString('hex');
    return safeEqual(computedHash, user.passwordHash);
}

function toBase64Url(obj) {
    return Buffer.from(JSON.stringify(obj)).toString('base64url');
}

function signHmac(text) {
    return crypto.createHmac('sha256', SECRET_KEY).update(text).digest('base64url');
}

/**
 * Membuat signed JWT manual (HMAC-SHA256) dengan masa berlaku (exp).
 */
function createToken(user) {
    const header = toBase64Url({ alg: 'HS256', typ: 'JWT' });
    const now = Math.floor(Date.now() / 1000);
    const payload = toBase64Url({
        sub: String(user.id ?? user._id),
        username: user.username,
        role: user.role || 'mahasiswa',
        iat: now,
        exp: now + TOKEN_EXPIRES_IN
    });
    const signature = signHmac(`${header}.${payload}`);
    return `${header}.${payload}.${signature}`;
}

/**
 * Memverifikasi tanda tangan dan masa berlaku token JWT manual.
 */
function verifyTokenString(token) {
    if (typeof token !== 'string') {
        throw buatError(401, 'Token tidak valid');
    }

    const parts = token.split('.');
    if (parts.length !== 3) {
        throw buatError(401, 'Format token tidak valid');
    }

    const [header, payload, signature] = parts;
    const expectedSignature = signHmac(`${header}.${payload}`);

    if (!safeEqual(signature, expectedSignature)) {
        throw buatError(401, 'Tanda tangan token tidak valid');
    }

    let decoded;
    try {
        decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    } catch {
        throw buatError(401, 'Payload token tidak dapat dibaca');
    }

    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
        throw buatError(401, 'Token sudah kedaluwarsa, silakan login kembali');
    }

    return decoded;
}

module.exports = {
    safeEqual,
    hashPassword,
    verifyPassword,
    createToken,
    verifyTokenString
};
