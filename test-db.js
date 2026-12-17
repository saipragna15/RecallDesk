const db = require("./database/db");

console.log("\n--- BUSINESSES ---");
console.table(
    db.prepare("SELECT * FROM businesses").all()
);

console.log("\n--- CUSTOMERS ---");
console.table(
    db.prepare("SELECT * FROM customers").all()
);

console.log("\nDatabase working successfully!");
