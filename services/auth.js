const crypto = require("crypto");
const argon2 = require("argon2");

function normalizeUsername(username) {
    return typeof username === "string"
        ? username.trim().toLowerCase()
        : "";
}

function createAuthService(db) {
    const dummyHashPromise = argon2.hash(
        crypto.randomBytes(32).toString("hex"),
        { type: argon2.argon2id }
    );

    async function createUser({ username, password, businessIds }) {
        const normalizedUsername = normalizeUsername(username);
        const uniqueBusinessIds = [...new Set(businessIds || [])];

        if (!/^[a-z0-9._-]{3,64}$/.test(normalizedUsername)) {
            throw new Error("Username must be 3-64 letters, numbers, or ._-");
        }
        if (typeof password !== "string" || password.length < 12 || password.length > 1024) {
            throw new Error("Password must be between 12 and 1024 characters");
        }
        if (uniqueBusinessIds.length === 0) {
            throw new Error("At least one business membership is required");
        }

        const findBusiness = db.prepare(
            "SELECT id FROM businesses WHERE id = ?"
        );
        for (const businessId of uniqueBusinessIds) {
            if (typeof businessId !== "string" || !findBusiness.get(businessId)) {
                throw new Error("Unknown business membership");
            }
        }

        const passwordHash = await argon2.hash(password, {
            type: argon2.argon2id
        });
        const insertUser = db.prepare(`
            INSERT INTO auth_users (username, password_hash)
            VALUES (?, ?)
        `);
        const insertMembership = db.prepare(`
            INSERT INTO business_memberships (user_id, business_id)
            VALUES (?, ?)
        `);
        const saveUser = db.transaction(() => {
            const result = insertUser.run(normalizedUsername, passwordHash);
            for (const businessId of uniqueBusinessIds) {
                insertMembership.run(result.lastInsertRowid, businessId);
            }
            return Number(result.lastInsertRowid);
        });

        return saveUser();
    }

    async function authenticate(username, password) {
        const normalizedUsername = normalizeUsername(username);
        const validInput = typeof password === "string" && password.length <= 1024;
        const user = validInput && /^[a-z0-9._-]{3,64}$/.test(normalizedUsername)
            ? db.prepare(`
                SELECT id, username, password_hash
                FROM auth_users
                WHERE username = ?
            `).get(normalizedUsername)
            : null;
        const hash = user ? user.password_hash : await dummyHashPromise;

        let passwordMatches = false;
        try {
            passwordMatches = validInput &&
                await argon2.verify(hash, password);
        } catch {
            passwordMatches = false;
        }

        if (!user || !passwordMatches) {
            return null;
        }

        return {
            id: user.id,
            username: user.username
        };
    }

    function listBusinesses(userId) {
        return db.prepare(`
            SELECT b.id, b.name, b.industry, m.role
            FROM businesses b
            JOIN business_memberships m ON m.business_id = b.id
            WHERE m.user_id = ?
            ORDER BY b.name
        `).all(userId);
    }

    function getUser(userId) {
        return db.prepare(`
            SELECT id, username
            FROM auth_users
            WHERE id = ?
        `).get(userId);
    }

    function getMembership(userId, businessId) {
        return db.prepare(`
            SELECT role
            FROM business_memberships
            WHERE user_id = ? AND business_id = ?
        `).get(userId, businessId);
    }

    return {
        authenticate,
        createUser,
        getMembership,
        getUser,
        listBusinesses
    };
}

module.exports = { createAuthService };
