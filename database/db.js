const Database = require("better-sqlite3");
const path = require("path");

const defaultDatabasePath = path.join(__dirname, "recalldesk.db");

function createDatabase(filename = defaultDatabasePath, { seed = true } = {}) {
    const db = new Database(filename);

    db.pragma("foreign_keys = ON");
    db.exec(`
        CREATE TABLE IF NOT EXISTS businesses (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            industry TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS customers (
            id INTEGER PRIMARY KEY,
            business_id TEXT NOT NULL,
            name TEXT NOT NULL,
            bank_id TEXT UNIQUE NOT NULL,
            FOREIGN KEY (business_id) REFERENCES businesses(id)
        );

        CREATE TABLE IF NOT EXISTS chats (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_id INTEGER NOT NULL,
            message TEXT NOT NULL,
            response TEXT NOT NULL,
            memory_count INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (customer_id) REFERENCES customers(id)
        );

        CREATE TABLE IF NOT EXISTS auth_users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS business_memberships (
            user_id INTEGER NOT NULL,
            business_id TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'agent'
                CHECK (role IN ('agent', 'admin')),
            PRIMARY KEY (user_id, business_id),
            FOREIGN KEY (user_id) REFERENCES auth_users(id) ON DELETE CASCADE,
            FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS memberships_by_business
            ON business_memberships(business_id, user_id);

        CREATE TABLE IF NOT EXISTS sessions (
            sid TEXT PRIMARY KEY,
            sess TEXT NOT NULL,
            expires_at INTEGER NOT NULL
        );

        CREATE INDEX IF NOT EXISTS sessions_by_expiry
            ON sessions(expires_at);
    `);

    if (seed) {
        const addBusiness = db.prepare(`
            INSERT OR IGNORE INTO businesses (id, name, industry)
            VALUES (?, ?, ?)
        `);
        const addCustomer = db.prepare(`
            INSERT OR IGNORE INTO customers (id, business_id, name, bank_id)
            VALUES (?, ?, ?, ?)
        `);

        db.transaction(() => {
            addBusiness.run("netconnect", "NetConnect", "Internet Services");
            addBusiness.run("shopease", "ShopEase", "E-Commerce");
            addCustomer.run(101, "netconnect", "Rahul", "rd_netconnect_101");
            addCustomer.run(102, "netconnect", "Priya", "rd_netconnect_102");
            addCustomer.run(103, "netconnect", "Arjun", "rd_netconnect_103");
            addCustomer.run(201, "shopease", "Sneha", "rd_shopease_201");
            addCustomer.run(202, "shopease", "Kiran", "rd_shopease_202");
            addCustomer.run(203, "shopease", "Anjali", "rd_shopease_203");
        })();
    }

    return db;
}

let defaultDatabase;

function getDefaultDatabase() {
    if (!defaultDatabase) {
        defaultDatabase = createDatabase();
    }
    return defaultDatabase;
}

module.exports = { createDatabase, getDefaultDatabase };
