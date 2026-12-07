const http = require('http');
const { PORT } = require('./Config/env.js');
const { connectToDb, ensureSeedData } = require('./Config/db.js');
const { kirimError, setCorsHeaders } = require('./Utils/menu.js');
const { verifyApiKey, extractUser } = require('./Middleware/middleware.js');
const handleAuthEndpoint = require('./Route/auth-route.js');
const v1Router = require('./Route/v1-route.js');
const v2Router = require('./Route/v2-route.js');
const { handleGraphQL } = require('./GraphQL/graphql-handler.js');

async function mainRouter(req, res) {
    setCorsHeaders(req, res);

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const segmen = url.pathname.split('/').filter(Boolean);

    // Validasi API Key wajib pada SELURUH request (REST maupun GraphQL)
    verifyApiKey(req);

    // Ekstrak user dari Bearer token jika dikirim (error 401 jika format/token tidak sah)
    await extractUser(req);

    if ((segmen[0] === 'login' || segmen[0] === 'register') && segmen.length === 1) {
        return await handleAuthEndpoint(req, res, segmen[0]);
    }

    if (segmen[0] === 'graphql' && segmen.length === 1) {
        return await handleGraphQL(req, res);
    }

    if (segmen[0] === 'v1') {
        return await v1Router(req, res, segmen, url);
    }

    if (segmen[0] === 'v2') {
        return await v2Router(req, res, segmen, url);
    }

    return kirimError(res, 404, 'Endpoint API tidak ditemukan');
}

async function startServer() {
    await connectToDb();
    await ensureSeedData();

    const server = http.createServer(async (req, res) => {
        res.on('finish', () => {
            console.log(`${new Date().toISOString()} | ${req.method} ${req.url} -> ${res.statusCode}`);
        });

        try {
            await mainRouter(req, res);
        } catch (err) {
            if (err.statusCode) {
                if (!res.headersSent) {
                    return kirimError(res, err.statusCode, err.message);
                }
                return;
            }
            console.error('Unhandled server error:', err);
            if (!res.headersSent) {
                kirimError(res, 500, 'Terjadi kesalahan pada server');
            }
        }
    });

    server.listen(PORT, () => {
        console.log(`\nNutriCheck UNTAD & Kota Palu v2 berjalan di http://localhost:${PORT}`);
        console.log('Kelompok 3:');
        console.log(' - Muh. Zufar Fauzan\t\tF5512520074');
        console.log(' - Nanda Chairunnisa\t\tF5512520041');
        console.log(' - Juan Terrin K. Samatimbang\tF5512520051');
        console.log(' - Mutiara Fajarianti\t\tF5512520043');
        console.log(' - Muh. Rizky Jumadil M.\tF5512520045\n');
    });

    return server;
}

if (require.main === module) {
    startServer().catch((err) => {
        console.error('Gagal menjalankan server:', err);
        process.exit(1);
    });
}

module.exports = {
    mainRouter,
    startServer
};
