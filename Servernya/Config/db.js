const { MongoClient, ObjectId } = require('mongodb');
const { usernameDB, passwordDB, namaDB } = require('./env.js');
const { hashPassword } = require('../Utils/token.js');
const { buatError } = require('../Utils/menu.js');

const uri = `mongodb+srv://${usernameDB}:${passwordDB}@cluster0.oznru4g.mongodb.net/${namaDB}?retryWrites=true&w=majority&appName=Cluster0`;

let dbConnection = null;
let mongoClient = null;

async function connectToDb() {
    if (dbConnection) return dbConnection;
    mongoClient = await MongoClient.connect(uri);
    dbConnection = mongoClient.db(namaDB);
    console.log('Berhasil terhubung ke MongoDB Atlas!');
    return dbConnection;
}

function getDb() {
    if (!dbConnection) {
        throw new Error('Database MongoDB belum terhubung.');
    }
    return dbConnection;
}

async function closeDb() {
    if (mongoClient) {
        await mongoClient.close();
        mongoClient = null;
        dbConnection = null;
    }
}

async function getNextNumericId(collection) {
    const latest = await collection
        .find({ id: { $type: 'number' } })
        .sort({ id: -1 })
        .limit(1)
        .toArray();

    return latest.length === 0 ? 1 : Number(latest[0].id) + 1;
}

function buildIdFilter(rawId, label = 'id') {
    const str = String(rawId || '').trim();
    const num = Number(str);
    if (Number.isInteger(num) && num >= 1 && String(num) === str) {
        return { id: num };
    }
    if (ObjectId.isValid(str)) {
        return { _id: new ObjectId(str) };
    }
    throw buatError(400, `Parameter ${label} tidak valid (gunakan ID numerik positif atau ObjectId)`);
}

async function ensureSeedData() {
    const db = getDb();
    const usersCol = db.collection('Users');
    const locationsCol = db.collection('Locations');
    const foodsCol = db.collection('Foods');
    const logsCol = db.collection('Food_Logs');

    const now = new Date();

    // 1. Migrasi user legacy (jika masih ada password plaintext dari PB1) & pastikan akun demo admin/mahasiswa tersedia
    const legacyPlaintextUsers = await usersCol
        .find({ password: { $exists: true }, passwordHash: { $exists: false } })
        .toArray();
    for (const legacy of legacyPlaintextUsers) {
        if (typeof legacy.password === 'string' && legacy.password.length > 0) {
            const { salt, passwordHash } = hashPassword(legacy.password);
            await usersCol.updateOne(
                { _id: legacy._id },
                {
                    $set: {
                        salt,
                        passwordHash,
                        role: legacy.role || 'mahasiswa',
                        fullName: legacy.fullName || legacy.username
                    },
                    $unset: { password: '' }
                }
            );
        }
    }

    const adminExists = await usersCol.findOne({ username: 'admin' });
    if (!adminExists) {
        const { salt, passwordHash } = hashPassword('AdminUntad2026!');
        await usersCol.insertOne({
            id: await getNextNumericId(usersCol),
            username: 'admin',
            fullName: 'Administrator Gizi UNTAD',
            role: 'admin',
            salt,
            passwordHash,
            createdAt: now
        });
    }

    const mhsExists = await usersCol.findOne({ username: 'mahasiswa' });
    if (!mhsExists) {
        const { salt, passwordHash } = hashPassword('Mahasiswa2026!');
        await usersCol.insertOne({
            id: await getNextNumericId(usersCol),
            username: 'mahasiswa',
            fullName: 'Mahasiswa UNTAD Palu',
            role: 'mahasiswa',
            salt,
            passwordHash,
            createdAt: now
        });
    }

    // 2. Seed Locations (Kantin UNTAD & Kuliner Kota Palu)
    const defaultLocations = [
        {
            id: 1,
            name: 'Kantin Utama Universitas Tadulako',
            area: 'Kampus UNTAD Tondo, Palu Timur',
            category: 'kantin_kampus',
            latitude: -0.8364,
            longitude: 119.8936,
            createdAt: now
        },
        {
            id: 2,
            name: 'Kantin Fakultas Teknik UNTAD',
            area: 'Kampus UNTAD Tondo, Palu Timur',
            category: 'kantin_kampus',
            latitude: -0.838,
            longitude: 119.8948,
            createdAt: now
        },
        {
            id: 3,
            name: 'Kawasan Kuliner Anjungan Nusantara Talise',
            area: 'Pantai Talise, Kota Palu',
            category: 'kuliner_kota',
            latitude: -0.8842,
            longitude: 119.8659,
            createdAt: now
        },
        {
            id: 4,
            name: 'Pusat Kuliner Taman Vatulemo Palu',
            area: 'Besusu Tengah, Kota Palu',
            category: 'kuliner_kota',
            latitude: -0.8965,
            longitude: 119.878,
            createdAt: now
        },
        {
            id: 5,
            name: 'Kantin Fakultas Kedokteran & Kesehatan UNTAD',
            area: 'Kampus UNTAD Tondo, Palu Timur',
            category: 'kantin_kampus',
            latitude: -0.835,
            longitude: 119.892,
            createdAt: now
        }
    ];

    for (const loc of defaultLocations) {
        await locationsCol.updateOne(
            { id: loc.id },
            { $setOnInsert: loc },
            { upsert: true }
        );
    }

    // 3. Seed Foods (Katalog lokal UNTAD/Palu tanpa menimpa cache Open Food Facts yang sudah ada)
    const defaultFoods = [
        {
            id: 1,
            name: 'Kaledo (Kaki Lembu Donggala)',
            brand: 'Kuliner Khas Palu',
            category: 'makanan_khas_palu',
            locationId: 3,
            portionGram: 350,
            nutrition: { calories: 480, protein: 32, fat: 28, carbs: 22 },
            source: 'local_palu',
            barcode: null,
            createdAt: now
        },
        {
            id: 2,
            name: 'Uta Dada Ayam Kampung',
            brand: 'Kuliner Khas Kaili Palu',
            category: 'makanan_khas_palu',
            locationId: 4,
            portionGram: 250,
            nutrition: { calories: 410, protein: 27, fat: 24, carbs: 18 },
            source: 'local_palu',
            barcode: null,
            createdAt: now
        },
        {
            id: 3,
            name: 'Nasi Campur Kantin Teknik',
            brand: 'Kantin FT UNTAD',
            category: 'menu_kantin',
            locationId: 2,
            portionGram: 300,
            nutrition: { calories: 520, protein: 22, fat: 16, carbs: 68 },
            source: 'local_untad',
            barcode: null,
            createdAt: now
        },
        {
            id: 4,
            name: 'Nasi Kuning Cakalang Palu',
            brand: 'Kantin Utama UNTAD',
            category: 'menu_kantin',
            locationId: 1,
            portionGram: 280,
            nutrition: { calories: 460, protein: 24, fat: 15, carbs: 56 },
            source: 'local_untad',
            barcode: null,
            createdAt: now
        },
        {
            id: 5,
            name: 'Sayur Kelor (Uta Kelo) & Ikan Bakar',
            brand: 'Kantin FKK UNTAD',
            category: 'menu_sehat_palu',
            locationId: 5,
            portionGram: 260,
            nutrition: { calories: 310, protein: 28, fat: 9, carbs: 29 },
            source: 'local_palu',
            barcode: null,
            createdAt: now
        }
    ];

    for (const food of defaultFoods) {
        await foodsCol.updateOne(
            { id: food.id },
            { $setOnInsert: food },
            { upsert: true }
        );
    }

    // 4. Seed awal Food_Logs jika koleksi masih kosong
    const logsCount = await logsCol.countDocuments();
    if (logsCount === 0) {
        const mhsUser = await usersCol.findOne({ username: 'mahasiswa' });
        const mhsUserId = mhsUser ? String(mhsUser.id ?? mhsUser._id) : '2';
        await logsCol.insertMany([
            {
                id: 1,
                userId: mhsUserId,
                username: 'mahasiswa',
                foodId: 4,
                locationId: 1,
                name: 'Nasi Kuning Cakalang Palu',
                portionGram: 280,
                nutrition: { calories: 460, protein: 24, fat: 15, carbs: 56 },
                mealTime: 'sarapan',
                notes: 'Sarapan sebelum kuliah pagi di UNTAD Tondo',
                createdAt: now,
                updatedAt: now
            },
            {
                id: 2,
                userId: mhsUserId,
                username: 'mahasiswa',
                foodId: 5,
                locationId: 5,
                name: 'Sayur Kelor (Uta Kelo) & Ikan Bakar',
                portionGram: 260,
                nutrition: { calories: 310, protein: 28, fat: 9, carbs: 29 },
                mealTime: 'makan_siang',
                notes: 'Makan siang sehat di Kantin FKK UNTAD',
                createdAt: now,
                updatedAt: now
            }
        ]);
    }
}

module.exports = {
    connectToDb,
    getDb,
    closeDb,
    getNextNumericId,
    buildIdFilter,
    ensureSeedData
};
