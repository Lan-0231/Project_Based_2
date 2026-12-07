const { bacaBody, kirimJSON } = require('../Utils/menu.js');
const locationService = require('../Service/location-service.js');
const foodService = require('../Service/food-service.js');
const foodLogService = require('../Service/food-log-service.js');

// ---------- LOCATIONS ----------
async function listLocations(req, res, url) {
    const category = url.searchParams.get('category')?.trim();
    const { locations } = await locationService.listLocations({ category });
    return kirimJSON(res, 200, {
        status: 'success',
        version: '2.0',
        count: locations.length,
        data: locations
    });
}

async function getLocation(req, res, id) {
    const location = await locationService.getLocationById(id, { includeFoods: true });
    return kirimJSON(res, 200, {
        status: 'success',
        version: '2.0',
        data: location
    });
}

async function createLocation(req, res) {
    const input = await bacaBody(req);
    const created = await locationService.createLocation(input);
    return kirimJSON(
        res,
        201,
        {
            status: 'success',
            version: '2.0',
            message: 'Lokasi kantin/kuliner UNTAD-Palu berhasil ditambahkan',
            data: created
        },
        { Location: `/v2/locations/${created.id}` }
    );
}

async function updateLocation(req, res, id) {
    const input = await bacaBody(req);
    const updated = await locationService.updateLocation(id, input);
    return kirimJSON(res, 200, {
        status: 'success',
        version: '2.0',
        message: 'Data lokasi berhasil diperbarui',
        data: updated
    });
}

async function deleteLocation(req, res, id) {
    const result = await locationService.deleteLocation(id);
    return kirimJSON(res, 200, {
        status: 'success',
        version: '2.0',
        ...result
    });
}

// ---------- FOODS ----------
async function listFoods(req, res, url) {
    const locationId = url.searchParams.get('locationId')?.trim();
    const category = url.searchParams.get('category')?.trim();
    const search = url.searchParams.get('search')?.trim();
    const foods = await foodService.listFoods({ locationId, category, search });
    return kirimJSON(res, 200, {
        status: 'success',
        version: '2.0',
        count: foods.length,
        data: foods
    });
}

async function searchFoods(req, res, url) {
    const keyword = url.searchParams.get('q') || '';
    const foods = await foodService.searchFoods(keyword);
    return kirimJSON(res, 200, {
        status: 'success',
        version: '2.0',
        message: 'Pencarian katalog makanan berhasil',
        count: foods.length,
        data: foods
    });
}

async function getFood(req, res, id) {
    const food = await foodService.getFoodById(id);
    return kirimJSON(res, 200, {
        status: 'success',
        version: '2.0',
        data: food
    });
}

async function createFood(req, res) {
    const input = await bacaBody(req);
    const created = await foodService.createFood(input);
    return kirimJSON(
        res,
        201,
        {
            status: 'success',
            version: '2.0',
            message: 'Menu makanan berhasil ditambahkan ke katalog',
            data: created
        },
        { Location: `/v2/foods/${created.id}` }
    );
}

async function updateFood(req, res, id) {
    const input = await bacaBody(req);
    const updated = await foodService.updateFood(id, input);
    return kirimJSON(res, 200, {
        status: 'success',
        version: '2.0',
        message: 'Menu makanan berhasil diperbarui',
        data: updated
    });
}

async function deleteFood(req, res, id) {
    const result = await foodService.deleteFood(id);
    return kirimJSON(res, 200, {
        status: 'success',
        version: '2.0',
        ...result
    });
}

// ---------- FOOD LOGS (CRUD UTAMA) ----------
async function listFoodLogs(req, res, url) {
    const date = url.searchParams.get('date')?.trim();
    const locationId = url.searchParams.get('locationId')?.trim();
    const allUsers = url.searchParams.get('allUsers') === 'true';

    const logs = await foodLogService.listFoodLogs(req.user, { date, locationId, allUsers });
    return kirimJSON(res, 200, {
        status: 'success',
        version: '2.0',
        message: 'Riwayat konsumsi makanan berhasil diambil',
        count: logs.length,
        data: logs
    });
}

async function getFoodLog(req, res, id) {
    const log = await foodLogService.getFoodLogById(req.user, id);
    return kirimJSON(res, 200, {
        status: 'success',
        version: '2.0',
        data: log
    });
}

async function createFoodLog(req, res) {
    const input = await bacaBody(req);
    const created = await foodLogService.createFoodLog(req.user, input);
    return kirimJSON(
        res,
        201,
        {
            status: 'success',
            version: '2.0',
            message: 'Catatan konsumsi makanan berhasil ditambahkan',
            data: created
        },
        { Location: `/v2/food-logs/${created.id}` }
    );
}

async function updateFoodLog(req, res, id) {
    const input = await bacaBody(req);
    const updated = await foodLogService.updateFoodLog(req.user, id, input);
    return kirimJSON(res, 200, {
        status: 'success',
        version: '2.0',
        message: 'Catatan konsumsi makanan berhasil diperbarui',
        data: updated
    });
}

async function deleteFoodLog(req, res, id) {
    const result = await foodLogService.deleteFoodLog(req.user, id);
    return kirimJSON(res, 200, {
        status: 'success',
        version: '2.0',
        ...result
    });
}

async function deleteAllFoodLogs(req, res) {
    const result = await foodLogService.deleteAllUserLogs(req.user);
    return kirimJSON(res, 200, {
        status: 'success',
        version: '2.0',
        ...result
    });
}

async function getNutritionSummary(req, res, url) {
    const date = url.searchParams.get('date')?.trim();
    const summary = await foodLogService.getNutritionSummaryV2(req.user, date);
    return kirimJSON(res, 200, {
        status: 'success',
        version: '2.0',
        message: 'Ringkasan nutrisi harian berhasil diambil',
        data: summary
    });
}

module.exports = {
    listLocations,
    getLocation,
    createLocation,
    updateLocation,
    deleteLocation,
    listFoods,
    searchFoods,
    getFood,
    createFood,
    updateFood,
    deleteFood,
    listFoodLogs,
    getFoodLog,
    createFoodLog,
    updateFoodLog,
    deleteFoodLog,
    deleteAllFoodLogs,
    getNutritionSummary
};
