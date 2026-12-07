const { ObjectId } = require('mongodb');
const { buatError } = require('../Utils/menu.js');

const VALID_MEAL_TIMES = ['sarapan', 'makan_siang', 'makan_malam', 'camilan'];
const VALID_LOCATION_CATEGORIES = ['kantin_kampus', 'kuliner_kota', 'kafe_belajar'];

function assertObject(input, label = 'Data input') {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw buatError(400, `${label} harus berupa objek JSON yang valid`);
    }
}

function InputanRegister(input) {
    assertObject(input);
    if (!input.username || !input.password) {
        throw buatError(400, 'Username dan password wajib diisi');
    }
    if (typeof input.username !== 'string' || input.username.trim().length < 3) {
        throw buatError(400, 'Username minimal 3 karakter');
    }
    if (typeof input.password !== 'string' || input.password.length < 8) {
        throw buatError(400, 'Password minimal 8 karakter');
    }
    if (input.fullName !== undefined && typeof input.fullName !== 'string') {
        throw buatError(400, 'fullName harus berupa teks');
    }

    return {
        username: input.username.trim(),
        password: input.password,
        fullName: input.fullName ? input.fullName.trim() : input.username.trim()
    };
}

function InputanLogin(input) {
    assertObject(input);
    if (!input.username || !input.password) {
        throw buatError(400, 'Username dan password wajib diisi');
    }
    if (typeof input.username !== 'string' || input.username.trim().length < 3) {
        throw buatError(400, 'Username minimal 3 karakter');
    }
    if (typeof input.password !== 'string' || input.password.length < 8) {
        throw buatError(400, 'Password minimal 8 karakter');
    }

    return {
        username: input.username.trim(),
        password: input.password
    };
}

function validateNutritionFields(nutrition) {
    assertObject(nutrition, 'Objek nutrition');
    const fields = ['calories', 'protein', 'fat', 'carbs'];
    const parsed = {};

    for (const field of fields) {
        if (nutrition[field] === undefined || nutrition[field] === null || nutrition[field] === '') {
            throw buatError(400, `Field 'nutrition.${field}' wajib diisi`);
        }
        const num = Number(nutrition[field]);
        if (Number.isNaN(num) || !Number.isFinite(num) || num < 0) {
            throw buatError(400, `Field 'nutrition.${field}' harus berupa angka >= 0`);
        }
        parsed[field] = Math.round(num * 10) / 10;
    }

    return parsed;
}

function InputanLocation(input) {
    assertObject(input, 'Data lokasi');
    if (typeof input.name !== 'string' || input.name.trim().length < 3) {
        throw buatError(400, 'Nama lokasi minimal 3 karakter');
    }
    if (typeof input.area !== 'string' || input.area.trim().length < 3) {
        throw buatError(400, 'Area lokasi (misal: Kampus UNTAD Tondo) wajib diisi minimal 3 karakter');
    }
    const category = typeof input.category === 'string' ? input.category.trim() : '';
    if (!VALID_LOCATION_CATEGORIES.includes(category)) {
        throw buatError(
            400,
            `Kategori lokasi wajib salah satu dari: ${VALID_LOCATION_CATEGORIES.join(', ')}`
        );
    }

    const lat = Number(input.latitude);
    const lon = Number(input.longitude);
    if (Number.isNaN(lat) || lat < -90 || lat > 90) {
        throw buatError(400, 'latitude harus berupa angka valid (-90 sampai 90)');
    }
    if (Number.isNaN(lon) || lon < -180 || lon > 180) {
        throw buatError(400, 'longitude harus berupa angka valid (-180 sampai 180)');
    }

    return {
        name: input.name.trim(),
        area: input.area.trim(),
        category,
        latitude: lat,
        longitude: lon
    };
}

function InputanFood(input) {
    assertObject(input, 'Data makanan');
    if (typeof input.name !== 'string' || input.name.trim().length < 3) {
        throw buatError(400, 'Nama makanan minimal 3 karakter');
    }
    if (typeof input.category !== 'string' || input.category.trim().length < 2) {
        throw buatError(400, 'Kategori makanan wajib diisi');
    }

    const locationId = Number(input.locationId);
    if (!Number.isInteger(locationId) || locationId < 1) {
        throw buatError(400, 'locationId harus berupa bilangan bulat positif');
    }

    const portionGram = Number(input.portionGram);
    if (Number.isNaN(portionGram) || portionGram <= 0) {
        throw buatError(400, 'portionGram harus lebih besar dari 0');
    }

    const nutrition = validateNutritionFields(input.nutrition);

    return {
        name: input.name.trim(),
        brand: typeof input.brand === 'string' && input.brand.trim() ? input.brand.trim() : 'Kuliner UNTAD/Palu',
        category: input.category.trim(),
        locationId,
        portionGram: Math.round(portionGram * 10) / 10,
        nutrition
    };
}

function InputanFoodLogV2(input) {
    assertObject(input, 'Data catatan makanan');
    if (typeof input.name !== 'string' || input.name.trim().length < 3) {
        throw buatError(400, 'Nama makanan minimal 3 karakter');
    }

    const locationId = Number(input.locationId);
    if (!Number.isInteger(locationId) || locationId < 1) {
        throw buatError(400, 'locationId wajib berupa bilangan bulat positif yang valid');
    }

    let foodId = null;
    if (input.foodId !== undefined && input.foodId !== null && input.foodId !== '') {
        const strFoodId = String(input.foodId).trim();
        const numFoodId = Number(strFoodId);
        if (Number.isInteger(numFoodId) && numFoodId >= 1 && String(numFoodId) === strFoodId) {
            foodId = numFoodId;
        } else if (ObjectId.isValid(strFoodId)) {
            foodId = strFoodId;
        } else {
            throw buatError(400, 'foodId harus berupa bilangan bulat positif atau ObjectId valid');
        }
    }

    const portionGram = Number(input.portionGram);
    if (Number.isNaN(portionGram) || portionGram <= 0) {
        throw buatError(400, 'portionGram harus berupa angka lebih besar dari 0');
    }

    const nutrition = validateNutritionFields(input.nutrition);

    const mealTime = input.mealTime ? String(input.mealTime).trim() : 'makan_siang';
    if (!VALID_MEAL_TIMES.includes(mealTime)) {
        throw buatError(400, `mealTime harus salah satu dari: ${VALID_MEAL_TIMES.join(', ')}`);
    }

    const notes = typeof input.notes === 'string' ? input.notes.trim() : '';

    return {
        name: input.name.trim(),
        locationId,
        foodId,
        portionGram: Math.round(portionGram * 10) / 10,
        nutrition,
        mealTime,
        notes
    };
}

function parsePositiveId(rawId, label = 'id') {
    const id = Number(rawId);
    if (!Number.isInteger(id) || id < 1) {
        throw buatError(400, `Parameter ${label} harus berupa bilangan bulat positif`);
    }
    return id;
}

module.exports = {
    VALID_MEAL_TIMES,
    VALID_LOCATION_CATEGORIES,
    InputanRegister,
    InputanLogin,
    InputanLocation,
    InputanFood,
    InputanFoodLogV2,
    parsePositiveId
};
