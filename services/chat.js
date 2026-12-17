const { generateResponse } = require("./groq");
const { retainMemory, recallMemory } = require("./hindsight");

function createChatService({
    generate = generateResponse,
    retain = retainMemory,
    recall = recallMemory
} = {}) {
    return async function chatWithMemory(bankId, message) {
        const memories = await recall(bankId, message);
        const response = await generate(message, memories);

        await retain(
            bankId,
            `Customer reported: ${message}`
        );

        return {
            response,
            memories,
            memoryCount: memories.length
        };
    };
}

const chatWithMemory = createChatService();

module.exports = { chatWithMemory, createChatService };
