/**
 * Membuat objek Error kustom dengan HTTP status code.
 */
function buatError(statusCode, pesan) {
    const err = new Error(pesan);
    err.statusCode = statusCode;
    err.message = pesan;
    return err;
}

/**
 * Mengirim respons JSON ke client dengan header tambahan opsional (misal Sunset/Location).
 */
function kirimJSON(res, statusCode, data, extraHeaders = {}) {
    if (res.headersSent) return;
    const body = JSON.stringify(data);
    res.writeHead(statusCode, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(body),
        ...extraHeaders
    });
    res.end(body);
}

/**
 * Mengirim respons error JSON ke client.
 */
function kirimError(res, statusCode, pesan, extraHeaders = {}) {
    kirimJSON(res, statusCode, { error: pesan }, extraHeaders);
}

/**
 * Membaca dan mem-parse JSON body request secara aman dari stream HTTP.
 */
function bacaBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', (chunk) => {
            body += chunk;
            if (body.length > 1024 * 1024) {
                reject(buatError(413, 'Ukuran body request terlalu besar'));
                req.destroy();
            }
        });
        req.on('end', () => {
            if (body.trim() === '') return resolve(null);
            try {
                resolve(JSON.parse(body));
            } catch (err) {
                reject(buatError(400, 'Body request bukan JSON yang valid'));
            }
        });
        req.on('error', reject);
    });
}

module.exports = {
    buatError,
    kirimJSON,
    kirimError,
    bacaBody
};
