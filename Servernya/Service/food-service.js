const { getDb, getNextNumericId, buildIdFilter } = require('../Config/db.js');
const { buatError } = require('../Utils/menu.js');
const { InputanFood, parsePositiveId } = require('../Validation/validation.js');
const { searchOpenFoodFacts } = require('./public-api-service.js');
const { normalizeLocation } = require('./location-service.js');

function normalizeFood(doc) {
    return {
        id: doc.id ?? doc._id.toString(),
        _id: doc._id ? doc._id.toString() : String(doc.id),
        name: doc.name,
        brand: doc.brand || 'Kuliner UNTAD/Palu',
        category: doc.category || 'produk_kemasan',
        locationId: doc.locationId ?? 1,
        portionGram: doc.portionGram ?? 100,
        nutrition: doc.nutrition || {
            calories: Number(doc.calories) || 0,
            protein: Number(doc.protein) || 0,
            fat: Number(doc.fat) || 0,
            carbs: Number(doc.carbs) || 0
        },
        source: doc.source || 'local_palu',
        barcode: doc.barcode || null,
        createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt
    };
}

async function attachLocation(foodDoc, locationsList = null) {
    const food = normalizeFood(foodDoc);
    const locations = locationsList || (await getDb().collection('Locations').find().toArray());
    const foundLoc = locations.find((loc) => loc.id === food.locationId) || null;
    return {
        ...food,
        location: foundLoc ? normalizeLocation(foundLoc) : null
    };
}

async function listFoods(filters = {}) {
    const db = getDb();
    const foodsCol = db.collection('Foods');
    const locationsCol = db.collection('Locations');

    const query = {};
    if (filters.locationId !== undefined && filters.locationId !== null && filters.locationId !== '') {
        query.locationId = parsePositiveId(filters.locationId, 'locationId');
    }
    if (filters.category) {
        query.category = String(filters.category).trim();
    }
    if (filters.search) {
        const regex = { $regex: String(filters.search).trim(), $options: 'i' };
        query.$or = [{ name: regex }, { brand: regex }];
    }

    const [foodDocs, locationDocs] = await Promise.all([
        foodsCol.find(query).sort({ id: 1 }).toArray(),
        locationsCol.find().toArray()
    ]);

    return Promise.all(foodDocs.map((f) => attachLocation(f, locationDocs)));
}

async function searchFoods(keyword) {
    const trimmed = typeof keyword === 'string' ? keyword.trim() : '';
    if (trimmed.length < 2) {
        throw buatError(400, 'Kata pencarian minimal 2 karakter');
    }
    if (trimmed.length > 100) {
        throw buatError(400, 'Kata pencarian maksimal 100 karakter');
    }

    const db = getDb();
    const foodsCol = db.collection('Foods');
    const locationsCol = db.collection('Locations');

    const [externalProducts, locationDocs] = await Promise.all([
        searchOpenFoodFacts(trimmed),
        locationsCol.find().toArray()
    ]);

    const regex = { $regex: trimmed, $options: 'i' };
    const localDocs = await foodsCol
        .find({ $or: [{ name: regex }, { brand: regex }] })
        .limit(10)
        .toArray();

    const combined = [...localDocs];

    for (const ext of externalProducts) {
        const matchQuery = ext.barcode
            ? { barcode: ext.barcode }
            : { name: { $regex: `^${ext.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } };

        const existing = await foodsCol.findOne(matchQuery);
        if (existing) {
            if (!combined.some((d) => String(d._id) === String(existing._id))) {
                combined.push(existing);
            }
        } else {
            const newItem = {
                id: await getNextNumericId(foodsCol),
                name: ext.name,
                brand: ext.brand,
                category: ext.category,
                locationId: 1,
                portionGram: ext.portionGram,
                nutrition: ext.nutrition,
                source: ext.source,
                barcode: ext.barcode,
                createdAt: new Date()
            };
            const res = await foodsCol.insertOne(newItem);
            newItem._id = res.insertedId;
            combined.push(newItem);
        }
    }

    return Promise.all(combined.map((f) => attachLocation(f, locationDocs)));
}

async function getFoodById(rawId) {
    const foodsCol = getDb().collection('Foods');
    const filter = buildIdFilter(rawId, 'foodId');
    const doc = await foodsCol.findOne(filter);

    if (!doc) {
        throw buatError(404, `Makanan dengan id ${rawId} tidak ditemukan`);
    }

    return attachLocation(doc);
}

async function createFood(input) {
    const clean = InputanFood(input);
    const db = getDb();
    const foodsCol = db.collection('Foods');
    const locationsCol = db.collection('Locations');

    const locExists = await locationsCol.findOne({ id: clean.locationId });
    if (!locExists) {
        throw buatError(400, `locationId ${clean.locationId} tidak ditemukan pada daftar lokasi UNTAD/Palu`);
    }

    const newFood = {
        id: await getNextNumericId(foodsCol),
        ...clean,
        source: 'manual_admin',
        barcode: null,
        createdAt: new Date()
    };

    const result = await foodsCol.insertOne(newFood);
    newFood._id = result.insertedId;
    return attachLocation(newFood);
}

async function updateFood(rawId, input) {
    const clean = InputanFood(input);
    const db = getDb();
    const foodsCol = db.collection('Foods');
    const locationsCol = db.collection('Locations');
    const filter = buildIdFilter(rawId, 'foodId');

    const locExists = await locationsCol.findOne({ id: clean.locationId });
    if (!locExists) {
        throw buatError(400, `locationId ${clean.locationId} tidak ditemukan pada daftar lokasi UNTAD/Palu`);
    }

    const updated = await foodsCol.findOneAndUpdate(
        filter,
        {
            $set: {
                ...clean,
                updatedAt: new Date()
            }
        },
        { returnDocument: 'after' }
    );

    if (!updated) {
        throw buatError(404, `Makanan dengan id ${rawId} tidak ditemukan`);
    }

    return attachLocation(updated);
}

async function deleteFood(rawId) {
    const foodsCol = getDb().collection('Foods');
    const filter = buildIdFilter(rawId, 'foodId');

    const deleted = await foodsCol.findOneAndDelete(filter);
    if (!deleted) {
        throw buatError(404, `Makanan dengan id ${rawId} tidak ditemukan`);
    }

    return {
        message: `Menu '${deleted.name}' berhasil dihapus`,
        deletedId: deleted.id ?? deleted._id.toString()
    };
}

module.exports = {
    normalizeFood,
    listFoods,
    searchFoods,
    getFoodById,
    createFood,
    updateFood,
    deleteFood
};
