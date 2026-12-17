require("dotenv").config();

const { retainMemory } = require("./services/hindsight");

const demoMemories = [
    {
        bank: "rd_netconnect_102",
        content: "Customer Priya has a 100 Mbps internet plan but receives only 20 Mbps. She already checked her cables. She also reported an incorrect extra charge of Rs. 299. Both issues remain unresolved."
    },
    {
        bank: "rd_netconnect_103",
        content: "Customer Arjun reports that his router frequently loses connectivity. Resetting the router did not resolve the issue. He prefers technician visits after 5 PM."
    },
    {
        bank: "rd_shopease_201",
        content: "Customer Sneha received damaged headphones in order SE4521. She requested a replacement and prefers a replacement instead of a refund. The request is pending."
    },
    {
        bank: "rd_shopease_202",
        content: "Customer Kiran returned a smartwatch from order SE7823. His refund of Rs. 2499 is pending. He previously contacted customer support twice."
    },
    {
        bank: "rd_shopease_203",
        content: "Customer Anjali ordered a black backpack under order SE9632 but received a blue backpack. She requested an exchange and prefers weekend delivery."
    }
];

async function seed() {
    for (const item of demoMemories) {
        try {
            await retainMemory(item.bank, item.content);
            console.log("SUCCESS:", item.bank);
        } catch (error) {
            console.error("FAILED:", item.bank, error.message);
        }
    }

    console.log("Demo memory preparation finished.");
}

seed();
