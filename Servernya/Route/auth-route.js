const authController = require('../Controller/auth-controller.js');
const { kirimError } = require('../Utils/menu.js');

async function handleAuthEndpoint(req, res, action, extraHeaders = {}) {
    if (action === 'register') {
        if (req.method !== 'POST') {
            res.setHeader('Allow', 'POST');
            return kirimError(res, 405, `Method ${req.method} tidak didukung untuk endpoint registrasi`, extraHeaders);
        }
        return await authController.register(req, res, extraHeaders);
    }

    if (action === 'login') {
        if (req.method !== 'POST') {
            res.setHeader('Allow', 'POST');
            return kirimError(res, 405, `Method ${req.method} tidak didukung untuk endpoint login`, extraHeaders);
        }
        return await authController.login(req, res, extraHeaders);
    }

    return kirimError(res, 404, 'Endpoint autentikasi tidak ditemukan', extraHeaders);
}

module.exports = handleAuthEndpoint;
