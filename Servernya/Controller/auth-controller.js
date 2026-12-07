const authService = require('../Service/auth-service.js');
const { bacaBody, kirimJSON } = require('../Utils/menu.js');

async function register(req, res, extraHeaders = {}) {
    const input = await bacaBody(req);
    const user = await authService.registerUser(input);
    return kirimJSON(
        res,
        201,
        {
            message: 'Registrasi akun berhasil',
            user
        },
        extraHeaders
    );
}

async function login(req, res, extraHeaders = {}) {
    const input = await bacaBody(req);
    const result = await authService.loginUser(input);
    return kirimJSON(
        res,
        200,
        {
            message: 'Login berhasil',
            ...result
        },
        extraHeaders
    );
}

module.exports = {
    register,
    login
};
