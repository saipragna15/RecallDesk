const readline = require("readline/promises");
const { stdin, stdout } = require("process");
const { getDefaultDatabase } = require("../database/db");
const { createAuthService } = require("../services/auth");

function askSecret(prompt) {
    return new Promise((resolve, reject) => {
        if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
            reject(new Error("Run this command from an interactive terminal"));
            return;
        }

        let value = "";
        stdout.write(prompt);
        stdin.setRawMode(true);
        stdin.resume();

        function finish(error) {
            stdin.removeListener("data", onData);
            stdin.setRawMode(false);
            stdout.write("\n");
            if (error) reject(error);
            else resolve(value);
        }

        function onData(chunk) {
            for (const character of chunk.toString()) {
                if (character === "\u0003") {
                    finish(new Error("User creation cancelled"));
                    return;
                }
                if (character === "\r" || character === "\n") {
                    finish();
                    return;
                }
                if (character === "\u007f" || character === "\b") {
                    value = value.slice(0, -1);
                    continue;
                }
                if (character >= " ") {
                    value += character;
                }
            }
        }

        stdin.on("data", onData);
    });
}

async function main() {
    const db = getDefaultDatabase();
    const prompt = readline.createInterface({ input: stdin, output: stdout });

    try {
        const businesses = db.prepare(
            "SELECT id, name FROM businesses ORDER BY id"
        ).all();
        stdout.write("Available businesses:\n");
        businesses.forEach(business => {
            stdout.write(`  ${business.id} — ${business.name}\n`);
        });

        const username = await prompt.question("Username: ");
        const businessIds = (await prompt.question(
            "Business IDs (comma-separated): "
        )).split(",").map(value => value.trim()).filter(Boolean);
        prompt.close();

        const password = await askSecret("Password (12+ characters): ");
        const confirmation = await askSecret("Confirm password: ");
        if (password !== confirmation) {
            throw new Error("Passwords do not match");
        }

        const userId = await createAuthService(db).createUser({
            username,
            password,
            businessIds
        });
        stdout.write(`Created user ${username.trim().toLowerCase()} (id ${userId}).\n`);
    } finally {
        if (!prompt.closed) prompt.close();
        db.close();
    }
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
