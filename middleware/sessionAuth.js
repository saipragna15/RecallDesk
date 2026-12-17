function requireSession(req, res, next) {
    const userId = req.session && Number(req.session.userId);
    if (!Number.isSafeInteger(userId) || userId <= 0) {
        return res.status(401).json({ error: "Authentication required" });
    }
    req.auth = { userId };
    next();
}

function createRequireBusinessMembership(authService, getBusinessId) {
    return (req, res, next) => {
        const businessId = getBusinessId(req);
        if (typeof businessId !== "string" || businessId.length === 0) {
            return res.status(404).json({ error: "Business not found" });
        }

        const membership = authService.getMembership(
            Number(req.session.userId),
            businessId
        );
        if (!membership) {
            return res.status(404).json({ error: "Business not found" });
        }

        req.businessId = businessId;
        req.businessRole = membership.role;
        next();
    };
}

module.exports = { createRequireBusinessMembership, requireSession };
