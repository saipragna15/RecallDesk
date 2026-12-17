const { HindsightClient } = require("@vectorize-io/hindsight-client");

function createHindsightService(client = null) {
    let hindsightClient = client;

    function getClient() {
        if (!hindsightClient) {
            const { HINDSIGHT_BASE_URL: baseUrl, HINDSIGHT_API_KEY: apiKey } =
                process.env;
            if (!baseUrl || !apiKey) {
                throw new Error("Hindsight configuration is required");
            }
            hindsightClient = new HindsightClient({ baseUrl, apiKey });
        }
        return hindsightClient;
    }

    async function retainMemory(bankId, content) {
        if (typeof bankId !== "string" || !bankId || typeof content !== "string") {
            throw new TypeError("Invalid Hindsight retain input");
        }
        return getClient().retain(bankId, content);
    }

    async function recallMemory(bankId, query) {
        if (
            typeof bankId !== "string" ||
            !bankId ||
            typeof query !== "string" ||
            !query.trim()
        ) {
            throw new TypeError("Invalid Hindsight recall input");
        }

        const result = await getClient().recall(bankId, query);
        if (!result || !Array.isArray(result.results)) {
            throw new Error("Hindsight returned an invalid recall response");
        }

        return result.results
            .filter(memory => memory && typeof memory.text === "string")
            .map(memory => memory.text);
    }

    return { recallMemory, retainMemory };
}

const defaultService = createHindsightService();

module.exports = {
    createHindsightService,
    recallMemory: defaultService.recallMemory,
    retainMemory: defaultService.retainMemory
};
