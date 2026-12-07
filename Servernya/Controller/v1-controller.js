const { SUNSET_DATE } = require('../Config/env.js');
const { kirimJSON } = require('../Utils/menu.js');
const foodService = require('../Service/food-service.js');
const foodLogService = require('../Service/food-log-service.js');

function getSunsetHeaders() {
    return {
        Sunset: SUNSET_DATE,
        Deprecation: 'true'
    };
}

function toLegacyFoodFormat(food) {
    return {
        _id: String(food.id),
        name: food.name,
        brand: food.brand || null,
        calories: food.nutrition?.calories ?? 0,
        protein: food.nutrition?.protein ?? 0,
        fat: food.nutrition?.fat ?? 0,
        carbs: food.nutrition?.carbs ?? 0,
        source: food.source || 'local_palu'
    };
}

async function searchFoodsV1(req, res, url) {
    const keyword = url.searchParams.get('q') || '';
    const foods = await foodService.searchFoods(keyword);
    const legacyFoods = foods.map(toLegacyFoodFormat);

    return kirimJSON(
        res,
        200,
        {
            message: 'Pencarian berhasil (v1)',
            count: legacyFoods.length,
            data: legacyFoods
        },
        getSunsetHeaders()
    );
}

async function getFoodHistoryV1(req, res, url) {
    const date = url.searchParams.get('date')?.trim();
    const all = url.searchParams.get('all') === 'true';

    const logs = await foodLogService.getFoodHistoryV1(req.user, { date, all });

    return kirimJSON(
        res,
        200,
        {
            message: 'Riwayat makanan berhasil diambil (v1)',
            count: logs.length,
            data: logs
        },
        getSunsetHeaders()
    );
}

async function getNutritionSummaryV1(req, res, url) {
    const date = url.searchParams.get('date')?.trim();
    const summary = await foodLogService.getNutritionSummaryV1(req.user, date);

    return kirimJSON(
        res,
        200,
        {
            message: 'Ringkasan nutrisi berhasil diambil (v1)',
            data: summary
        },
        getSunsetHeaders()
    );
}

module.exports = {
    getSunsetHeaders,
    searchFoodsV1,
    getFoodHistoryV1,
    getNutritionSummaryV1
};
