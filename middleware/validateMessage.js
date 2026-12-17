const MAX_MESSAGE_LENGTH = 4000;

function validateMessage(req, res, next) {
    const body = req.body;

    if (
        !body ||
        typeof body.message !== "string" ||
        !body.message.trim() ||
        body.message.length > MAX_MESSAGE_LENGTH
    ) {
        return res.status(400).json({
            error: `Message must contain 1-${MAX_MESSAGE_LENGTH} characters`
        });
    }

    if (
        body.useMemory !== undefined &&
        typeof body.useMemory !== "boolean"
    ) {
        return res.status(400).json({
            error: "useMemory must be a boolean"
        });
    }

    next();
}

module.exports = { MAX_MESSAGE_LENGTH, validateMessage };
