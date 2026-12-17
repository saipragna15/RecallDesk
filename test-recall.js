require("dotenv").config();

const { recallMemory } = require("./services/hindsight");

async function test() {
    try {
        const memories = await recallMemory(
            "rd_netconnect_101",
            "What internet problems did Rahul report and what solutions has he already tried?"
        );

        console.log("Hindsight recall completed!");
        console.log("Recalled customer memories:");

        if (memories.length === 0) {
            console.log("No memories found yet.");
        }

        memories.forEach((memory, index) => {
            console.log(`${index + 1}. ${memory}`);
        });

    } catch (error) {
        console.error("Recall error:", error.message);
    }
}

test();
