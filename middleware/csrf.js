const crypto = require("crypto");

function issueCsrfToken(req) {
    if (!req.session.csrfToken) {
        req.session.csrfToken = crypto.randomBytes(32).toString("hex");
    }
    return req.session.csrfToken;
}

function requireCsrf(req, res, next) {
    const expected = req.session && req.session.csrfToken;
    const supplied = req.get("X-CSRF-Token");

    if (
        typeof expected !== "string" ||
        typeof supplied !== "string" ||
        expected.length !== supplied.length ||
        !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(supplied))
    ) {
        return res.status(403).json({ error: "Invalid CSRF token" });
    }

    next();
}

module.exports = { issueCsrfToken, requireCsrf };
