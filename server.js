const express = require("express");
const path = require("path");
const session = require("express-session");
const { createAuthRouter } = require("./routes/auth");
const { createChatRouter } = require("./routes/chat");
const { createCompareRouter } = require("./routes/compare");
const { requireCsrf } = require("./middleware/csrf");
const { createOriginGuard } = require("./middleware/originGuard");
const { requireSession } = require("./middleware/sessionAuth");
const { createRateLimits } = require("./middleware/rateLimits");
const { createAuthService } = require("./services/auth");
const { SQLiteSessionStore } = require("./services/sqliteSessionStore");
const { chatWithMemory } = require("./services/chat");
const { generateResponse } = require("./services/groq");
const { recallMemory } = require("./services/hindsight");
const { getDefaultDatabase } = require("./database/db");

const SESSION_COOKIE_NAME = "recalldesk.sid";
const SESSION_MAX_AGE = 8 * 60 * 60 * 1000;

function createApp(options = {}) {
    const db = options.db || getDefaultDatabase();
    const authService = options.authService || createAuthService(db);
    const sessionSecret = options.sessionSecret || process.env.SESSION_SECRET;
    const secureCookies = options.secureCookies ??
        process.env.NODE_ENV === "production";

    if (typeof sessionSecret !== "string" || sessionSecret.length < 32) {
        throw new Error("SESSION_SECRET must contain at least 32 characters");
    }

    const port = options.port || Number(process.env.PORT) || 3001;
    const appOrigin = options.appOrigin ||
        process.env.APP_ORIGIN ||
        (process.env.NODE_ENV === "production"
            ? ""
            : `http://localhost:${port}`);
    if (!appOrigin) {
        throw new Error("APP_ORIGIN is required in production");
    }
    const rateLimits = createRateLimits(options.rateLimitOverrides);
    const app = express();

    if (process.env.NODE_ENV === "production") {
        app.set("trust proxy", 1);
    }

    app.use(createOriginGuard(appOrigin));
    app.use(express.json({ limit: "16kb" }));
    app.use(rateLimits.unauthenticated);

    app.use(session({
        name: SESSION_COOKIE_NAME,
        secret: sessionSecret,
        store: options.sessionStore || new SQLiteSessionStore(db),
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: "lax",
            secure: secureCookies,
            maxAge: SESSION_MAX_AGE,
            path: "/"
        }
    }));

    app.get("/api/health", (_req, res) => {
        res.json({
            project: "RecallDesk",
            status: "online",
            comparison: "enabled"
        });
    });

    app.use("/api/auth", createAuthRouter({
        authService,
        loginLimiter: rateLimits.login,
        secureCookies
    }));

    app.use("/api", requireSession, rateLimits.authenticated);

    const protectedOptions = {
        db,
        authService,
        chatWithMemory: options.chatWithMemory || chatWithMemory,
        generateResponse: options.generateResponse || generateResponse,
        recallMemory: options.recallMemory || recallMemory,
        chatLimiter: rateLimits.chat,
        compareLimiter: rateLimits.compare
    };

    app.use("/api", createChatRouter({
        ...protectedOptions,
        csrfProtection: requireCsrf
    }));
    app.use("/api", createCompareRouter({
        ...protectedOptions,
        csrfProtection: requireCsrf
    }));

    app.use("/api", (_req, res) => {
        res.status(404).json({
            error: "API endpoint not found"
        });
    });

    app.use(express.static(path.join(__dirname, "public")));

    app.use((error, _req, res, next) => {
        if (res.headersSent) {
            return next(error);
        }
        if (error.type === "entity.too.large") {
            return res.status(413).json({ error: "Request body is too large" });
        }
        console.error("Request error:", error.message);
        res.status(500).json({ error: "Request failed" });
    });

    return app;
}

function start() {
    require("dotenv").config();
    const port = Number(process.env.PORT) || 3001;
    const app = createApp({ port });
    const server = app.listen(port, () => {
        console.log("RecallDesk server is running");
        console.log("Chat API loaded");
        console.log("Comparison API loaded");
        console.log(`http://localhost:${port}`);
    });

    server.on("error", error => {
        console.error("Server error:", error.message);
        process.exit(1);
    });

    return server;
}

if (require.main === module) {
    start();
}

module.exports = { createApp, start };
