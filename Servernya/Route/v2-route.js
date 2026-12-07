const { kirimError } = require('../Utils/menu.js');
const { requireAuth, requireRole } = require('../Middleware/middleware.js');
const v2Controller = require('../Controller/v2-controller.js');

async function handleLocations(req, res, segmen, url) {
    if (segmen.length === 2) {
        if (req.method === 'GET') return await v2Controller.listLocations(req, res, url);
        if (req.method === 'POST') {
            requireRole(req.user, ['admin']);
            return await v2Controller.createLocation(req, res);
        }
        res.setHeader('Allow', 'GET, POST');
        return kirimError(res, 405, `Method ${req.method} tidak didukung untuk /v2/locations`);
    }

    if (segmen.length === 3) {
        const id = segmen[2];
        if (req.method === 'GET') return await v2Controller.getLocation(req, res, id);
        if (req.method === 'PUT') {
            requireRole(req.user, ['admin']);
            return await v2Controller.updateLocation(req, res, id);
        }
        if (req.method === 'DELETE') {
            requireRole(req.user, ['admin']);
            return await v2Controller.deleteLocation(req, res, id);
        }
        res.setHeader('Allow', 'GET, PUT, DELETE');
        return kirimError(res, 405, `Method ${req.method} tidak didukung untuk /v2/locations/:id`);
    }

    return kirimError(res, 404, 'Endpoint /v2/locations tidak ditemukan');
}

async function handleFoods(req, res, segmen, url) {
    if (segmen.length === 2) {
        if (req.method === 'GET') return await v2Controller.listFoods(req, res, url);
        if (req.method === 'POST') {
            requireRole(req.user, ['admin']);
            return await v2Controller.createFood(req, res);
        }
        res.setHeader('Allow', 'GET, POST');
        return kirimError(res, 405, `Method ${req.method} tidak didukung untuk /v2/foods`);
    }

    if (segmen.length === 3 && segmen[2] === 'search') {
        if (req.method === 'GET') return await v2Controller.searchFoods(req, res, url);
        res.setHeader('Allow', 'GET');
        return kirimError(res, 405, `Method ${req.method} tidak didukung untuk /v2/foods/search`);
    }

    if (segmen.length === 3) {
        const id = segmen[2];
        if (req.method === 'GET') return await v2Controller.getFood(req, res, id);
        if (req.method === 'PUT') {
            requireRole(req.user, ['admin']);
            return await v2Controller.updateFood(req, res, id);
        }
        if (req.method === 'DELETE') {
            requireRole(req.user, ['admin']);
            return await v2Controller.deleteFood(req, res, id);
        }
        res.setHeader('Allow', 'GET, PUT, DELETE');
        return kirimError(res, 405, `Method ${req.method} tidak didukung untuk /v2/foods/:id`);
    }

    return kirimError(res, 404, 'Endpoint /v2/foods tidak ditemukan');
}

async function handleFoodLogs(req, res, segmen, url) {
    if (segmen.length === 2) {
        if (req.method === 'GET') {
            requireAuth(req.user);
            return await v2Controller.listFoodLogs(req, res, url);
        }
        if (req.method === 'POST') {
            requireAuth(req.user);
            return await v2Controller.createFoodLog(req, res);
        }
        if (req.method === 'DELETE') {
            requireAuth(req.user);
            return await v2Controller.deleteAllFoodLogs(req, res);
        }
        res.setHeader('Allow', 'GET, POST, DELETE');
        return kirimError(res, 405, `Method ${req.method} tidak didukung untuk /v2/food-logs`);
    }

    if (segmen.length === 3) {
        const id = segmen[2];
        if (req.method === 'GET') {
            requireAuth(req.user);
            return await v2Controller.getFoodLog(req, res, id);
        }
        if (req.method === 'PUT') {
            requireAuth(req.user);
            return await v2Controller.updateFoodLog(req, res, id);
        }
        if (req.method === 'DELETE') {
            requireAuth(req.user);
            return await v2Controller.deleteFoodLog(req, res, id);
        }
        res.setHeader('Allow', 'GET, PUT, DELETE');
        return kirimError(res, 405, `Method ${req.method} tidak didukung untuk /v2/food-logs/:id`);
    }

    return kirimError(res, 404, 'Endpoint /v2/food-logs tidak ditemukan');
}

async function v2Router(req, res, segmen, url) {
    const resource = segmen[1];

    if (resource === 'locations') {
        return await handleLocations(req, res, segmen, url);
    }

    if (resource === 'foods') {
        return await handleFoods(req, res, segmen, url);
    }

    if (resource === 'food-logs') {
        return await handleFoodLogs(req, res, segmen, url);
    }

    if (resource === 'nutrition-summary' && segmen.length === 2) {
        if (req.method !== 'GET') {
            res.setHeader('Allow', 'GET');
            return kirimError(res, 405, `Method ${req.method} tidak didukung untuk /v2/nutrition-summary`);
        }
        requireAuth(req.user);
        return await v2Controller.getNutritionSummary(req, res, url);
    }

    return kirimError(res, 404, 'Endpoint API v2 tidak ditemukan');
}

module.exports = v2Router;
