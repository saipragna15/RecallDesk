function createOriginGuard(allowedOrigin) {
    let parsedOrigin;
    try {
        parsedOrigin = new URL(allowedOrigin);
    } catch {
        throw new Error("APP_ORIGIN must be a valid absolute URL");
    }

    if (
        !["http:", "https:"].includes(parsedOrigin.protocol) ||
        parsedOrigin.pathname !== "/" ||
        parsedOrigin.search ||
        parsedOrigin.hash ||
        parsedOrigin.username ||
        parsedOrigin.password
    ) {
        throw new Error(
            "APP_ORIGIN must be an HTTP(S) origin without a path or credentials"
        );
    }

    return (req, res, next) => {
        const origin = req.get("Origin");

        if (origin && origin !== parsedOrigin.origin) {
            return res.status(403).json({ error: "Origin not allowed" });
        }

        if (origin) {
            res.setHeader("Access-Control-Allow-Origin", parsedOrigin.origin);
            res.setHeader("Access-Control-Allow-Credentials", "true");
            res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
            res.setHeader(
                "Access-Control-Allow-Headers",
                "Content-Type, X-CSRF-Token"
            );
            res.setHeader("Vary", "Origin");
        }

        if (req.method === "OPTIONS") {
            return origin
                ? res.sendStatus(204)
                : res.status(403).json({ error: "Origin required" });
        }

        next();
    };
}

module.exports = { createOriginGuard };
