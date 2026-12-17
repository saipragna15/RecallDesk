const session = require("express-session");

class SQLiteSessionStore extends session.Store {
    constructor(db) {
        super();
        this.db = db;
        this.getSession = db.prepare(
            "SELECT sess, expires_at FROM sessions WHERE sid = ?"
        );
        this.saveSession = db.prepare(`
            INSERT OR REPLACE INTO sessions (sid, sess, expires_at)
            VALUES (?, ?, ?)
        `);
        this.deleteSession = db.prepare(
            "DELETE FROM sessions WHERE sid = ?"
        );
        this.deleteExpired = db.prepare(
            "DELETE FROM sessions WHERE expires_at <= ?"
        );
    }

    get(sessionId, callback) {
        try {
            const row = this.getSession.get(sessionId);
            if (!row) {
                return callback(null, null);
            }
            if (row.expires_at <= Date.now()) {
                this.deleteSession.run(sessionId);
                return callback(null, null);
            }
            callback(null, JSON.parse(row.sess));
        } catch (error) {
            callback(error);
        }
    }

    set(sessionId, value, callback = () => {}) {
        try {
            const expiresAt = value.cookie && value.cookie.expires
                ? new Date(value.cookie.expires).getTime()
                : Date.now() + (value.cookie && value.cookie.maxAge || 0);

            if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
                this.deleteSession.run(sessionId);
                return callback(null);
            }

            this.saveSession.run(sessionId, JSON.stringify(value), expiresAt);
            this.deleteExpired.run(Date.now());
            callback(null);
        } catch (error) {
            callback(error);
        }
    }

    touch(sessionId, value, callback = () => {}) {
        this.set(sessionId, value, callback);
    }

    destroy(sessionId, callback = () => {}) {
        try {
            this.deleteSession.run(sessionId);
            callback(null);
        } catch (error) {
            callback(error);
        }
    }
}

module.exports = { SQLiteSessionStore };
