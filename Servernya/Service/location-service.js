const { getDb, getNextNumericId, buildIdFilter } = require('../Config/db.js');
const { buatError } = require('../Utils/menu.js');
const { InputanLocation } = require('../Validation/validation.js');
const { fetchPaluWeather } = require('./public-api-service.js');

function normalizeLocation(doc) {
    return {
        id: doc.id ?? doc._id.toString(),
        name: doc.name,
        area: doc.area,
        category: doc.category,
        latitude: doc.latitude,
        longitude: doc.longitude,
        createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt,
        ...(doc.updatedAt
            ? { updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : doc.updatedAt }
            : {})
    };
}

async function enrichLocation(doc, includeFoods = false) {
    const loc = normalizeLocation(doc);
    const weather = await fetchPaluWeather(loc.latitude, loc.longitude);
    const enriched = {
        ...loc,
        weather
    };

    if (includeFoods) {
        const foodsCol = getDb().collection('Foods');
        const relatedFoods = await foodsCol.find({ locationId: loc.id }).toArray();
        enriched.foods = relatedFoods.map((f) => ({
            id: f.id ?? f._id.toString(),
            name: f.name,
            brand: f.brand || null,
            category: f.category || 'produk_kemasan',
            locationId: f.locationId ?? 1,
            portionGram: f.portionGram ?? 100,
            nutrition: f.nutrition || {
                calories: Number(f.calories) || 0,
                protein: Number(f.protein) || 0,
                fat: Number(f.fat) || 0,
                carbs: Number(f.carbs) || 0
            },
            source: f.source || 'local_palu'
        }));
    }

    return enriched;
}

async function listLocations(filters = {}) {
    const locationsCol = getDb().collection('Locations');
    const query = {};
    if (filters.category) {
        query.category = String(filters.category).trim();
    }

    const docs = await locationsCol.find(query).sort({ id: 1 }).toArray();
    const locations = await Promise.all(docs.map((doc) => enrichLocation(doc, false)));

    return { locations };
}

async function getLocationById(rawId, options = { includeFoods: true }) {
    const locationsCol = getDb().collection('Locations');
    const filter = buildIdFilter(rawId, 'locationId');
    const doc = await locationsCol.findOne(filter);

    if (!doc) {
        throw buatError(404, `Lokasi dengan id ${rawId} tidak ditemukan`);
    }

    return enrichLocation(doc, options.includeFoods);
}

async function createLocation(input) {
    const clean = InputanLocation(input);
    const locationsCol = getDb().collection('Locations');

    const newLocation = {
        id: await getNextNumericId(locationsCol),
        ...clean,
        createdAt: new Date()
    };

    await locationsCol.insertOne(newLocation);
    return enrichLocation(newLocation, false);
}

async function updateLocation(rawId, input) {
    const clean = InputanLocation(input);
    const locationsCol = getDb().collection('Locations');
    const filter = buildIdFilter(rawId, 'locationId');

    const result = await locationsCol.findOneAndUpdate(
        filter,
        {
            $set: {
                ...clean,
                updatedAt: new Date()
            }
        },
        { returnDocument: 'after' }
    );

    if (!result) {
        throw buatError(404, `Lokasi dengan id ${rawId} tidak ditemukan`);
    }

    return enrichLocation(result, false);
}

async function deleteLocation(rawId) {
    const locationsCol = getDb().collection('Locations');
    const filter = buildIdFilter(rawId, 'locationId');

    const deleted = await locationsCol.findOneAndDelete(filter);
    if (!deleted) {
        throw buatError(404, `Lokasi dengan id ${rawId} tidak ditemukan`);
    }

    return {
        message: `Lokasi '${deleted.name}' berhasil dihapus`,
        deletedId: deleted.id ?? deleted._id.toString()
    };
}

module.exports = {
    normalizeLocation,
    listLocations,
    getLocationById,
    createLocation,
    updateLocation,
    deleteLocation
};
