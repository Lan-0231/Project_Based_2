const { kirimError } = require('../Utils/menu.js');
const { requireAuth } = require('../Middleware/middleware.js');
const v1Controller = require('../Controller/v1-controller.js');
const handleAuthEndpoint = require('./auth-route.js');

/**
 * Router API v1 (Backward Compatible Project Based 1)
 * Seluruh respons v1 menyertakan header Sunset & Deprecation.
 */
async function v1Router(req, res, segmen, url) {
    const sunsetHeaders = v1Controller.getSunsetHeaders();
    Object.entries(sunsetHeaders).forEach(([k, v]) => res.setHeader(k, v));

    const resource = segmen[1];

    if (resource === 'auth' && segmen.length === 3) {
        return await handleAuthEndpoint(req, res, segmen[2], sunsetHeaders);
    }

    if (resource === 'menu') {
        const sub = segmen[2];
        if (sub === 'search') {
            if (req.method !== 'GET') {
                res.setHeader('Allow', 'GET');
                return kirimError(res, 405, `Method ${req.method} tidak didukung pada /v1/menu/search`, sunsetHeaders);
            }
            requireAuth(req.user);
            return await v1Controller.searchFoodsV1(req, res, url);
        }

        if (sub === 'history') {
            if (req.method !== 'GET') {
                res.setHeader('Allow', 'GET');
                return kirimError(res, 405, `Method ${req.method} tidak didukung pada /v1/menu/history`, sunsetHeaders);
            }
            requireAuth(req.user);
            return await v1Controller.getFoodHistoryV1(req, res, url);
        }

        if (sub === 'summary') {
            if (req.method !== 'GET') {
                res.setHeader('Allow', 'GET');
                return kirimError(res, 405, `Method ${req.method} tidak didukung pada /v1/menu/summary`, sunsetHeaders);
            }
            requireAuth(req.user);
            return await v1Controller.getNutritionSummaryV1(req, res, url);
        }
    }

    return kirimError(res, 404, 'Endpoint API v1 tidak ditemukan', sunsetHeaders);
}

module.exports = v1Router;
