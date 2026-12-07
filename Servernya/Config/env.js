const fs = require('fs');
const path = require('path');

/**
 * Memuat variabel environment dari file .env secara manual menggunakan modul bawaan fs
 * (kompatibel juga bila server dijalankan dengan `node --env-file=.env`).
 */
function loadEnvFile() {
    const envPath = path.resolve(__dirname, '../../.env');
    if (!fs.existsSync(envPath)) {
        return;
    }

    const content = fs.readFileSync(envPath, 'utf8');
    const lines = content.split(/\r?\n/);

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;

        const eqIndex = line.indexOf('=');
        if (eqIndex === -1) continue;

        const key = line.slice(0, eqIndex).trim();
        let value = line.slice(eqIndex + 1).trim();

        if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
        ) {
            value = value.slice(1, -1);
        }

        if (process.env[key] === undefined) {
            process.env[key] = value;
        }
    }
}

loadEnvFile();

const PORT = Number(process.env.PORT) || 3000;
const API_KEY = process.env.API_KEY;
const SECRET_KEY = process.env.SECRET_KEY;
const TOKEN_EXPIRES_IN = Number(process.env.TOKEN_EXPIRES_IN) || 3600;
const SUNSET_DATE = process.env.SUNSET_DATE || 'Wed, 30 Jun 2027 23:59:59 GMT';
const usernameDB = process.env.usernameDB;
const passwordDB = process.env.passwordDB;
const namaDB = process.env.namaDB;

if (!API_KEY || !SECRET_KEY) {
    throw new Error('Konfigurasi .env tidak lengkap: API_KEY dan SECRET_KEY wajib diisi.');
}

if (!usernameDB || !passwordDB || !namaDB) {
    throw new Error('Konfigurasi .env tidak lengkap: usernameDB, passwordDB, dan namaDB wajib diisi.');
}

module.exports = {
    PORT,
    API_KEY,
    SECRET_KEY,
    TOKEN_EXPIRES_IN,
    SUNSET_DATE,
    usernameDB,
    passwordDB,
    namaDB,
    loadEnvFile
};
