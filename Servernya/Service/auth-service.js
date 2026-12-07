const { getDb, getNextNumericId } = require('../Config/db.js');
const { TOKEN_EXPIRES_IN } = require('../Config/env.js');
const { buatError } = require('../Utils/menu.js');
const { hashPassword, verifyPassword, createToken } = require('../Utils/token.js');
const { InputanRegister, InputanLogin } = require('../Validation/validation.js');

function escapeRegex(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function registerUser(input) {
    const clean = InputanRegister(input);
    const usersCol = getDb().collection('Users');

    const exists = await usersCol.findOne({
        username: { $regex: `^${escapeRegex(clean.username)}$`, $options: 'i' }
    });

    if (exists) {
        throw buatError(400, 'Username sudah terdaftar, silakan gunakan username lain');
    }

    const { salt, passwordHash } = hashPassword(clean.password);
    const newId = await getNextNumericId(usersCol);
    const now = new Date();

    const newUser = {
        id: newId,
        username: clean.username,
        fullName: clean.fullName,
        role: 'mahasiswa',
        salt,
        passwordHash,
        createdAt: now
    };

    await usersCol.insertOne(newUser);

    return {
        id: newUser.id,
        username: newUser.username,
        fullName: newUser.fullName,
        role: newUser.role,
        createdAt: now.toISOString()
    };
}

async function loginUser(input) {
    const clean = InputanLogin(input);
    const usersCol = getDb().collection('Users');

    const user = await usersCol.findOne({ username: clean.username });
    if (!user || !verifyPassword(clean.password, user)) {
        throw buatError(401, 'Username atau password salah');
    }

    const token = createToken(user);
    return {
        token,
        tokenType: 'Bearer',
        expiresIn: TOKEN_EXPIRES_IN,
        user: {
            id: user.id ?? user._id.toString(),
            username: user.username,
            fullName: user.fullName || user.username,
            role: user.role || 'mahasiswa'
        }
    };
}

module.exports = {
    registerUser,
    loginUser
};
