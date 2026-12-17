const express = require("express");
const { validateMessage } = require("../middleware/validateMessage");
const {
    createRequireBusinessMembership,
    requireSession
} = require("../middleware/sessionAuth");

function createChatRouter({
    db,
    authService,
    chatWithMemory,
    generateResponse,
    chatLimiter,
    csrfProtection
}) {
    const router = express.Router();
    const authorizeBusiness = createRequireBusinessMembership(
        authService,
        req => req.params.businessId || req.body.businessId
    );

    router.use(requireSession);

    router.get("/businesses", (req, res) => {
        const businesses = authService
            .listBusinesses(req.auth.userId)
            .map(({ id, name, industry }) => ({ id, name, industry }));
        res.json(businesses);
    });

    router.get("/customers/:businessId", authorizeBusiness, (req, res) => {
        const customers = db.prepare(`
            SELECT c.id, c.name
            FROM customers c
            JOIN business_memberships m ON m.business_id = c.business_id
            WHERE c.business_id = ? AND m.user_id = ?
            ORDER BY c.id
        `).all(req.businessId, req.auth.userId);

        res.json(customers);
    });

    router.post(
        "/chat",
        csrfProtection,
        validateMessage,
        authorizeBusiness,
        chatLimiter,
        async (req, res) => {
            try {
                const { customerId, message, useMemory = true } = req.body;
                const numericCustomerId = Number(customerId);

                if (!Number.isSafeInteger(numericCustomerId) || numericCustomerId <= 0) {
                    return res.status(400).json({ error: "Invalid customerId" });
                }

                const customer = db.prepare(`
                    SELECT c.id, c.name, c.business_id, c.bank_id
                    FROM customers c
                    JOIN business_memberships m ON m.business_id = c.business_id
                    WHERE c.id = ? AND c.business_id = ? AND m.user_id = ?
                `).get(
                    numericCustomerId,
                    req.businessId,
                    req.auth.userId
                );

                if (!customer) {
                    return res.status(404).json({
                        error: "Customer not found"
                    });
                }

                const result = useMemory
                    ? await chatWithMemory(customer.bank_id, message)
                    : {
                        response: await generateResponse(message),
                        memories: [],
                        memoryCount: 0
                    };

                if (
                    !result ||
                    typeof result.response !== "string" ||
                    !Array.isArray(result.memories) ||
                    !Number.isInteger(result.memoryCount)
                ) {
                    throw new Error("Chat service returned an invalid response");
                }

                db.prepare(`
                    INSERT INTO chats
                    (customer_id, message, response, memory_count)
                    VALUES (?, ?, ?, ?)
                `).run(
                    customer.id,
                    message,
                    result.response,
                    result.memoryCount
                );

                res.json({
                    success: true,
                    customer: customer.name,
                    businessId: req.businessId,
                    response: result.response,
                    memories: result.memories,
                    memoryCount: result.memoryCount
                });
            } catch (error) {
                console.error("Chat error:", error.message);
                res.status(500).json({
                    error: "Unable to process customer message"
                });
            }
        }
    );

    router.get(
        "/history/:businessId/:customerId",
        authorizeBusiness,
        (req, res) => {
            const customerId = Number(req.params.customerId);
            if (!Number.isSafeInteger(customerId) || customerId <= 0) {
                return res.status(404).json({ error: "Customer not found" });
            }

            const customer = db.prepare(`
                SELECT c.id
                FROM customers c
                JOIN business_memberships m ON m.business_id = c.business_id
                WHERE c.id = ? AND c.business_id = ? AND m.user_id = ?
            `).get(
                customerId,
                req.businessId,
                req.auth.userId
            );

            if (!customer) {
                return res.status(404).json({ error: "Customer not found" });
            }

            const history = db.prepare(`
                SELECT id, message, response, memory_count, created_at
                FROM chats
                WHERE customer_id = ?
                ORDER BY id ASC
            `).all(customer.id);

            res.json(history);
        }
    );

    return router;
}

module.exports = { createChatRouter };
