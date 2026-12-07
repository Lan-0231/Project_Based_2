const { getDb, getNextNumericId, buildIdFilter } = require('../Config/db.js');
const { buatError } = require('../Utils/menu.js');
const { InputanFoodLogV2, parsePositiveId } = require('../Validation/validation.js');
const { fetchPaluWeather } = require('./public-api-service.js');
const { normalizeLocation } = require('./location-service.js');
const { normalizeFood } = require('./food-service.js');

function assertValidDateStr(dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        throw buatError(400, 'Format tanggal tidak valid. Harap gunakan YYYY-MM-DD');
    }
    const parsed = new Date(`${dateStr}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) {
        throw buatError(400, 'Format tanggal tidak valid. Harap gunakan YYYY-MM-DD');
    }
}

function normalizeFoodLog(doc) {
    return {
        id: doc.id ?? doc._id.toString(),
        _id: doc._id ? doc._id.toString() : String(doc.id),
        userId: String(doc.userId),
        username: doc.username,
        foodId: doc.foodId ?? null,
        locationId: doc.locationId ?? 1,
        name: doc.name,
        portionGram: doc.portionGram ?? Number(doc.portion) ?? 100,
        nutrition: doc.nutrition || {
            calories: Number(doc.calories) || 0,
            protein: Number(doc.protein) || 0,
            fat: Number(doc.fat) || 0,
            carbs: Number(doc.carbs) || 0
        },
        mealTime: doc.mealTime || 'makan_siang',
        notes: doc.notes || '',
        createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt,
        updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : (doc.updatedAt || null)
    };
}

function enrichFoodLog(doc, locations, foods) {
    const log = normalizeFoodLog(doc);
    const locDoc = locations.find((loc) => loc.id === log.locationId) || null;
    const foodDoc = log.foodId
        ? foods.find((f) => f.id === log.foodId || String(f._id) === String(log.foodId)) || null
        : null;

    return {
        ...log,
        location: locDoc ? normalizeLocation(locDoc) : null,
        food: foodDoc ? normalizeFood(foodDoc) : null
    };
}

function buildOwnershipQuery(user) {
    const userIdStr = String(user.id);
    const orList = [{ userId: userIdStr }, { username: user.username }];
    if (user._id) {
        orList.push({ userId: user._id.toString() });
    }
    return { $or: orList };
}

function isOwner(logDoc, user) {
    if (String(logDoc.userId) === String(user.id)) return true;
    if (user._id && String(logDoc.userId) === user._id.toString()) return true;
    if (logDoc.username && logDoc.username === user.username) return true;
    return false;
}

/**
 * Mengambil daftar food-logs v2 (nested nutrition, portionGram, relasi location & food).
 */
async function listFoodLogs(user, filters = {}) {
    const db = getDb();
    const logsCol = db.collection('Food_Logs');
    const locationsCol = db.collection('Locations');
    const foodsCol = db.collection('Foods');

    const conditions = [];
    const showAllUsers = user.role === 'admin' && filters.allUsers === true;
    if (!showAllUsers) {
        conditions.push(buildOwnershipQuery(user));
    }

    if (filters.date) {
        assertValidDateStr(filters.date);
        const startOfDay = new Date(`${filters.date}T00:00:00`);
        const endOfDay = new Date(`${filters.date}T23:59:59.999`);
        conditions.push({ createdAt: { $gte: startOfDay, $lte: endOfDay } });
    }

    if (filters.locationId) {
        const locId = parsePositiveId(filters.locationId, 'locationId');
        conditions.push({ locationId: locId });
    }

    const query = conditions.length === 0 ? {} : conditions.length === 1 ? conditions[0] : { $and: conditions };

    const [logDocs, locations, foods] = await Promise.all([
        logsCol.find(query).sort({ createdAt: -1 }).toArray(),
        locationsCol.find().toArray(),
        foodsCol.find().toArray()
    ]);

    return logDocs.map((doc) => enrichFoodLog(doc, locations, foods));
}

async function getFoodLogById(user, rawId) {
    const db = getDb();
    const filter = buildIdFilter(rawId, 'id');

    const [doc, locations, foods] = await Promise.all([
        db.collection('Food_Logs').findOne(filter),
        db.collection('Locations').find().toArray(),
        db.collection('Foods').find().toArray()
    ]);

    if (!doc) {
        throw buatError(404, `Catatan makanan dengan id ${rawId} tidak ditemukan`);
    }

    if (user.role !== 'admin' && !isOwner(doc, user)) {
        throw buatError(403, 'Akses ditolak: Anda tidak berhak melihat catatan makanan milik pengguna lain');
    }

    return enrichFoodLog(doc, locations, foods);
}

async function createFoodLog(user, input) {
    const clean = InputanFoodLogV2(input);
    const db = getDb();
    const logsCol = db.collection('Food_Logs');
    const locationsCol = db.collection('Locations');
    const foodsCol = db.collection('Foods');

    const locDoc = await locationsCol.findOne({ id: clean.locationId });
    if (!locDoc) {
        throw buatError(400, `locationId ${clean.locationId} tidak ditemukan pada daftar lokasi UNTAD/Palu`);
    }

    if (clean.foodId !== null) {
        const foodFilter = buildIdFilter(clean.foodId, 'foodId');
        const foodExists = await foodsCol.findOne(foodFilter);
        if (!foodExists) {
            throw buatError(400, `foodId ${clean.foodId} tidak ditemukan pada katalog makanan`);
        }
    }

    const now = new Date();
    const newLog = {
        id: await getNextNumericId(logsCol),
        userId: String(user.id),
        username: user.username,
        ...clean,
        createdAt: now,
        updatedAt: now
    };

    const result = await logsCol.insertOne(newLog);
    newLog._id = result.insertedId;

    const [locations, foods] = await Promise.all([
        locationsCol.find().toArray(),
        foodsCol.find().toArray()
    ]);

    return enrichFoodLog(newLog, locations, foods);
}

async function updateFoodLog(user, rawId, input) {
    const db = getDb();
    const logsCol = db.collection('Food_Logs');
    const locationsCol = db.collection('Locations');
    const foodsCol = db.collection('Foods');
    const filter = buildIdFilter(rawId, 'id');

    const existing = await logsCol.findOne(filter);
    if (!existing) {
        throw buatError(404, `Catatan makanan dengan id ${rawId} tidak ditemukan`);
    }

    if (user.role !== 'admin' && !isOwner(existing, user)) {
        throw buatError(403, 'Akses ditolak: Anda tidak berhak mengubah catatan makanan milik pengguna lain');
    }

    const clean = InputanFoodLogV2(input);
    const locDoc = await locationsCol.findOne({ id: clean.locationId });
    if (!locDoc) {
        throw buatError(400, `locationId ${clean.locationId} tidak ditemukan pada daftar lokasi UNTAD/Palu`);
    }

    if (clean.foodId !== null) {
        const foodFilter = buildIdFilter(clean.foodId, 'foodId');
        const foodExists = await foodsCol.findOne(foodFilter);
        if (!foodExists) {
            throw buatError(400, `foodId ${clean.foodId} tidak ditemukan pada katalog makanan`);
        }
    }

    const updated = await logsCol.findOneAndUpdate(
        filter,
        {
            $set: {
                ...clean,
                updatedAt: new Date()
            }
        },
        { returnDocument: 'after' }
    );

    const [locations, foods] = await Promise.all([
        locationsCol.find().toArray(),
        foodsCol.find().toArray()
    ]);

    return enrichFoodLog(updated, locations, foods);
}

async function deleteFoodLog(user, rawId) {
    const logsCol = getDb().collection('Food_Logs');
    const filter = buildIdFilter(rawId, 'id');

    const existing = await logsCol.findOne(filter);
    if (!existing) {
        throw buatError(404, `Catatan makanan dengan id ${rawId} tidak ditemukan`);
    }

    if (user.role !== 'admin' && !isOwner(existing, user)) {
        throw buatError(403, 'Akses ditolak: Anda tidak berhak menghapus catatan makanan milik pengguna lain');
    }

    await logsCol.deleteOne(filter);
    return {
        message: 'Catatan makanan berhasil dihapus',
        deletedId: existing.id ?? existing._id.toString(),
        deletedCount: 1
    };
}

async function deleteAllUserLogs(user) {
    const logsCol = getDb().collection('Food_Logs');
    const result = await logsCol.deleteMany(buildOwnershipQuery(user));
    return {
        message: `${result.deletedCount} catatan makanan berhasil dihapus`,
        deletedCount: result.deletedCount
    };
}

async function getNutritionSummaryV2(user, dateStr) {
    const targetDate = dateStr || new Date().toLocaleDateString('en-CA');
    const logs = await listFoodLogs(user, { date: targetDate });

    let calories = 0;
    let protein = 0;
    let fat = 0;
    let carbs = 0;

    for (const item of logs) {
        calories += Number(item.nutrition?.calories) || 0;
        protein += Number(item.nutrition?.protein) || 0;
        fat += Number(item.nutrition?.fat) || 0;
        carbs += Number(item.nutrition?.carbs) || 0;
    }

    const round1 = (v) => Math.round(v * 10) / 10;
    const untadWeather = await fetchPaluWeather(-0.8364, 119.8936);

    return {
        date: targetDate,
        username: user.username,
        itemCount: logs.length,
        totals: {
            calories: round1(calories),
            protein: round1(protein),
            fat: round1(fat),
            carbs: round1(carbs)
        },
        untadEnvironment: {
            location: 'Kampus UNTAD Tondo, Kota Palu',
            weather: untadWeather
        }
    };
}

/**
 * Format backward-compatible v1 (Project Based 1: field flat portion, calories, protein, fat, carbs).
 */
async function getFoodHistoryV1(user, options = {}) {
    const logs = await listFoodLogs(user, options.all ? {} : { date: options.date });
    return logs.map((log) => ({
        _id: String(log._id || log.id),
        name: log.name,
        portion: log.portionGram,
        calories: log.nutrition.calories,
        protein: log.nutrition.protein,
        fat: log.nutrition.fat,
        carbs: log.nutrition.carbs,
        userId: String(log.userId),
        username: log.username,
        createdAt: log.createdAt
    }));
}

async function getNutritionSummaryV1(user, dateStr) {
    const targetDate = dateStr || new Date().toLocaleDateString('en-CA');
    const summary = await getNutritionSummaryV2(user, targetDate);
    return {
        date: summary.date,
        itemCount: summary.itemCount,
        calories: summary.totals.calories,
        protein: summary.totals.protein,
        fat: summary.totals.fat,
        carbs: summary.totals.carbs
    };
}

module.exports = {
    listFoodLogs,
    getFoodLogById,
    createFoodLog,
    updateFoodLog,
    deleteFoodLog,
    deleteAllUserLogs,
    getNutritionSummaryV2,
    getFoodHistoryV1,
    getNutritionSummaryV1
};
