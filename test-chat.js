require("dotenv").config();

const { chatWithMemory } = require("./services/chat");

async function test() {
    try {
        const result = await chatWithMemory(
            "rd_netconnect_101",
            "My internet is disconnecting again. What should I do?"
        );

        console.log("\n--- RECALLED MEMORIES ---");
        console.log(result.memories);

        console.log("\n--- AI RESPONSE ---");
        console.log(result.response);

        console.log("\nMemories used:", result.memoryCount);
        console.log("New interaction stored successfully!");

    } catch (error) {
        console.error("Chat error:", error.message);
    }
}

test();
