const express = require("express");
const { issueCsrfToken, requireCsrf } = require("../middleware/csrf");
const { requireSession } = require("../middleware/sessionAuth");

function createAuthRouter({ authService, loginLimiter, secureCookies }) {
    const router = express.Router();

    router.get("/csrf", (req, res) => {
        res.json({ csrfToken: issueCsrfToken(req) });
    });

    router.post("/login", loginLimiter, requireCsrf, async (req, res, next) => {
        try {
            const user = await authService.authenticate(
                req.body && req.body.username,
                req.body && req.body.password
            );

            if (!user) {
                return res.status(401).json({
                    error: "Invalid username or password"
                });
            }

            req.session.regenerate(error => {
                if (error) {
                    return next(error);
                }

                req.session.userId = user.id;
                const csrfToken = issueCsrfToken(req);
                req.session.save(saveError => {
                    if (saveError) {
                        return next(saveError);
                    }

                    res.json({
                        user: { id: user.id, username: user.username },
                        csrfToken
                    });
                });
            });
        } catch (error) {
            next(error);
        }
    });

    router.get("/me", requireSession, (req, res) => {
        const user = authService.getUser(Number(req.session.userId));
        if (!user) {
            return req.session.destroy(() => {
                res.status(401).json({ error: "Authentication required" });
            });
        }

        res.json({
            user: { id: user.id, username: user.username },
            businesses: authService.listBusinesses(user.id)
        });
    });

    router.post("/logout", requireSession, requireCsrf, (req, res, next) => {
        req.session.destroy(error => {
            if (error) {
                return next(error);
            }
            res.clearCookie("recalldesk.sid", {
                httpOnly: true,
                sameSite: "lax",
                secure: secureCookies,
                path: "/"
            });
            res.status(204).end();
        });
    });

    return router;
}

module.exports = { createAuthRouter };
