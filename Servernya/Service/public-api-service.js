/**
 * Layanan integrasi Public API (backend-only) dengan fault tolerance:
 * 1. Open-Meteo API: cuaca real-time area Kampus UNTAD & Kota Palu + rekomendasi hidrasi
 * 2. Open Food Facts API: katalog nutrisi makanan (dari Project Based 1)
 */

const CACHE_TTL_MS = 5 * 60 * 1000;
const weatherCache = new Map();

function describeWeatherCode(code) {
    if (code === 0) return 'Cerah';
    if (code >= 1 && code <= 3) return 'Cerah Berawan';
    if (code >= 45 && code <= 48) return 'Berkabut';
    if (code >= 51 && code <= 67) return 'Hujan Ringan - Sedang';
    if (code >= 80 && code <= 82) return 'Hujan Lokal';
    if (code >= 95) return 'Hujan Petir';
    return 'Berawan';
}

function buildHydrationAdvice(temperatureC) {
    if (typeof temperatureC !== 'number') {
        return 'Cuaca Palu cenderung hangat; jaga asupan air minimal 2 liter per hari.';
    }
    if (temperatureC >= 32) {
        return `Suhu Palu cukup panas (${temperatureC}°C); tingkatkan asupan air minum minimal 2.5-3 liter dan pilih makanan berkuah/tinggi mineral.`;
    }
    if (temperatureC >= 27) {
        return `Suhu hangat khas Palu (${temperatureC}°C); pertahankan hidrasi minimal 2 liter per hari dan porsi seimbang.`;
    }
    return `Suhu sejuk (${temperatureC}°C); pertahankan pola makan bergizi seimbang.`;
}

/**
 * Mengambil cuaca real-time UNTAD / Kota Palu dari Open-Meteo dengan fallback aman.
 */
async function fetchPaluWeather(latitude = -0.8364, longitude = 119.8936) {
    const cacheKey = `${Number(latitude).toFixed(3)},${Number(longitude).toFixed(3)}`;
    const cached = weatherCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
        return cached.value;
    }

    const fallback = {
        available: false,
        source: 'Open-Meteo (fallback)',
        temperatureC: null,
        windSpeedKmh: null,
        humidityPercent: null,
        condition: 'Data cuaca tidak tersedia',
        hydrationTip: buildHydrationAdvice(null),
        observedAt: null
    };

    try {
        const url = new URL('https://api.open-meteo.com/v1/forecast');
        url.searchParams.set('latitude', String(latitude));
        url.searchParams.set('longitude', String(longitude));
        url.searchParams.set('current', 'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code');
        url.searchParams.set('timezone', 'Asia/Makassar');

        const response = await fetch(url, {
            headers: { 'User-Agent': 'NutriCheck-UNTAD/2.0' },
            signal: AbortSignal.timeout(4000)
        });

        if (!response.ok) {
            return fallback;
        }

        const payload = await response.json();
        const current = payload && payload.current;
        if (!current) {
            return fallback;
        }

        const result = {
            available: true,
            source: 'Open-Meteo API',
            temperatureC: current.temperature_2m ?? null,
            windSpeedKmh: current.wind_speed_10m ?? null,
            humidityPercent: current.relative_humidity_2m ?? null,
            condition: describeWeatherCode(current.weather_code),
            hydrationTip: buildHydrationAdvice(current.temperature_2m),
            observedAt: current.time || null
        };

        weatherCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, value: result });
        return result;
    } catch (err) {
        console.warn('[Open-Meteo fallback]:', err.message);
        return fallback;
    }
}

/**
 * Mencari makanan eksternal via Open Food Facts dengan timeout & fallback array kosong.
 */
async function searchOpenFoodFacts(keyword) {
    try {
        const url = new URL('https://world.openfoodfacts.org/cgi/search.pl');
        url.searchParams.set('search_terms', keyword);
        url.searchParams.set('search_simple', '1');
        url.searchParams.set('action', 'process');
        url.searchParams.set('json', '1');
        url.searchParams.set('page_size', '8');
        url.searchParams.set('fields', 'code,product_name,brands,nutriments');

        const response = await fetch(url, {
            headers: { 'User-Agent': 'NutriCheck-UNTAD/2.0' },
            signal: AbortSignal.timeout(5000)
        });

        if (!response.ok) {
            return [];
        }

        const result = await response.json();
        const products = Array.isArray(result.products) ? result.products : [];

        return products
            .filter((p) => p.product_name)
            .map((p) => {
                const n = p.nutriments || {};
                const round1 = (val) => (val != null && !Number.isNaN(Number(val)) ? Math.round(Number(val) * 10) / 10 : 0);
                return {
                    barcode: p.code || null,
                    name: String(p.product_name).trim(),
                    brand: p.brands ? String(p.brands).trim() : 'Open Food Facts',
                    category: 'produk_kemasan',
                    portionGram: 100,
                    nutrition: {
                        calories: round1(n['energy-kcal_100g']),
                        protein: round1(n.proteins_100g),
                        fat: round1(n.fat_100g),
                        carbs: round1(n.carbohydrates_100g)
                    },
                    source: 'open_food_facts'
                };
            });
    } catch (err) {
        console.warn('[Open Food Facts fallback]:', err.message);
        return [];
    }
}

module.exports = {
    fetchPaluWeather,
    searchOpenFoodFacts
};
