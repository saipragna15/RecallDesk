require("dotenv").config();

const { retainMemory } = require("./services/hindsight");

async function test() {
    try {
        await retainMemory(
            "rd_netconnect_101",
            "Customer Rahul reports internet disconnections between 7 PM and 10 PM. He already restarted his router, but the problem was not resolved."
        );

        console.log("Hindsight connected successfully!");
        console.log("Customer memory stored successfully!");

    } catch (error) {
        console.error("Hindsight error:", error.message);
    }
}

test();
