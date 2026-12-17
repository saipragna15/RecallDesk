const { getDefaultDatabase } = require("../database/db");
const { createAuthService } = require("../services/auth");

async function main() {
    const username = process.env.DEMO_USERNAME;
    const password = process.env.DEMO_PASSWORD;

    if (!username || !password) {
        throw new Error("Demo account configuration is missing");
    }

    const db = getDefaultDatabase();

    try {
        const existing = db.prepare(
            "SELECT id FROM auth_users WHERE username = ?"
        ).get(username.trim().toLowerCase());

        if (!existing) {
            await createAuthService(db).createUser({
                username,
                password,
                businessIds: ["netconnect", "shopease"]
            });

            console.log("Demo account created successfully");
        }
    } finally {
        db.close();
    }
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
