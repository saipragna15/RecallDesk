require("dotenv").config();

const { generateResponse } = require("./services/groq");

async function test() {
    try {
        const response = await generateResponse(
            "My internet keeps disconnecting."
        );

        console.log("Groq connected successfully!");
        console.log(response);
    } catch (error) {
        console.error("Groq error:", error.message);
    }
}

test();
