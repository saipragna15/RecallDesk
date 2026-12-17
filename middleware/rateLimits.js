const { rateLimit } = require("express-rate-limit");

function createRateLimits(overrides = {}) {
    function limiter(name, defaults) {
        const options = { ...defaults, ...(overrides[name] || {}) };
        return rateLimit({
            ...options,
            standardHeaders: true,
            legacyHeaders: false,
            handler(_req, res) {
                res.status(429).json({ error: "Too many requests" });
            }
        });
    }

    return {
        login: limiter("login", {
            windowMs: 15 * 60 * 1000,
            limit: 10
        }),
        unauthenticated: limiter("unauthenticated", {
            windowMs: 60 * 1000,
            limit: 120
        }),
        authenticated: limiter("authenticated", {
            windowMs: 60 * 1000,
            limit: 120,
            keyGenerator(req) {
                return `user:${req.session.userId}`;
            }
        }),
        chat: limiter("chat", {
            windowMs: 60 * 1000,
            limit: 20,
            keyGenerator(req) {
                return `user:${req.session.userId}:business:${req.businessId}`;
            }
        }),
        compare: limiter("compare", {
            windowMs: 60 * 1000,
            limit: 5,
            keyGenerator(req) {
                return `user:${req.session.userId}:business:${req.businessId}`;
            }
        })
    };
}

module.exports = { createRateLimits };
