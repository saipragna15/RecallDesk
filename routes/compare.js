const express = require("express");
const { validateMessage } = require("../middleware/validateMessage");
const {
    createRequireBusinessMembership,
    requireSession
} = require("../middleware/sessionAuth");

function createCompareRouter({
    db,
    authService,
    recallMemory,
    generateResponse,
    compareLimiter,
    csrfProtection
}) {
    const router = express.Router();
    const authorizeBusiness = createRequireBusinessMembership(
        authService,
        req => req.body.businessId
    );

    router.use(requireSession);

    router.post(
        "/compare",
        csrfProtection,
        validateMessage,
        authorizeBusiness,
        compareLimiter,
        async (req, res) => {
            try {
                const numericCustomerId = Number(req.body.customerId);
                if (!Number.isSafeInteger(numericCustomerId) || numericCustomerId <= 0) {
                    return res.status(400).json({ error: "Invalid customerId" });
                }

                const customer = db.prepare(`
                    SELECT c.id, c.name, c.bank_id
                    FROM customers c
                    JOIN business_memberships m ON m.business_id = c.business_id
                    WHERE c.id = ? AND c.business_id = ? AND m.user_id = ?
                `).get(
                    numericCustomerId,
                    req.businessId,
                    req.auth.userId
                );

                if (!customer) {
                    return res.status(404).json({ error: "Customer not found" });
                }

                const memories = await recallMemory(customer.bank_id, req.body.message);
                const [withMemory, withoutMemory] = await Promise.all([
                    generateResponse(req.body.message, memories),
                    generateResponse(req.body.message)
                ]);

                res.json({
                    customer: customer.name,
                    withMemory,
                    withoutMemory,
                    memories,
                    memoryCount: memories.length
                });
            } catch (error) {
                console.error("Comparison error:", error.message);
                res.status(500).json({ error: "Comparison failed" });
            }
        }
    );

    return router;
}

module.exports = { createCompareRouter };
