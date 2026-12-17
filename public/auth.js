(() => {
    let csrfToken;
    let csrfPromise;

    function loginUrl() {
        const returnTo = `${window.location.pathname}${window.location.search}`;
        return `/login.html?returnTo=${encodeURIComponent(returnTo)}`;
    }

    function safeReturnTo() {
        const candidate = new URLSearchParams(window.location.search).get("returnTo");
        if (!candidate || !candidate.startsWith("/") || candidate.startsWith("//")) {
            return "/";
        }

        try {
            const target = new URL(candidate, window.location.origin);
            return target.origin === window.location.origin &&
                target.pathname !== "/login.html"
                ? `${target.pathname}${target.search}${target.hash}`
                : "/";
        } catch {
            return "/";
        }
    }

    async function getCsrfToken() {
        if (csrfToken) return csrfToken;
        if (!csrfPromise) {
            csrfPromise = fetch("/api/auth/csrf", {
                credentials: "same-origin"
            }).then(async response => {
                const data = await response.json();
                if (!response.ok || typeof data.csrfToken !== "string") {
                    throw new Error("Unable to start a secure session");
                }
                csrfToken = data.csrfToken;
                return csrfToken;
            }).finally(() => {
                csrfPromise = null;
            });
        }
        return csrfPromise;
    }

    async function api(path, options = {}) {
        const method = (options.method || "GET").toUpperCase();
        const headers = new Headers(options.headers || {});
        if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
            headers.set("X-CSRF-Token", await getCsrfToken());
        }

        const response = await fetch(`/api${path}`, {
            ...options,
            method,
            headers,
            credentials: "same-origin"
        });
        const data = response.status === 204
            ? null
            : await response.json().catch(() => ({}));

        if (response.status === 401 && path !== "/auth/login") {
            if (window.location.pathname !== "/login.html") {
                window.location.assign(loginUrl());
            }
        }
        if (!response.ok) {
            throw new Error(data && data.error || "Request failed");
        }

        if (path === "/auth/login" && data && data.csrfToken) {
            csrfToken = data.csrfToken;
        }
        return data;
    }

    function bindLogout(button) {
        if (!button) return;
        button.addEventListener("click", async () => {
            button.disabled = true;
            try {
                await api("/auth/logout", { method: "POST" });
            } catch (error) {
                button.textContent = error.message;
            } finally {
                csrfToken = null;
                window.location.assign("/login.html");
            }
        });
    }

    const form = document.getElementById("loginForm");
    if (form) {
        const status = document.getElementById("loginStatus");
        form.addEventListener("submit", async event => {
            event.preventDefault();
            const submit = form.querySelector("button[type=submit]");
            submit.disabled = true;
            status.textContent = "Signing in...";

            try {
                await api("/auth/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        username: document.getElementById("username").value,
                        password: document.getElementById("password").value
                    })
                });
                window.location.replace(safeReturnTo());
            } catch (error) {
                status.textContent = error.message;
                document.getElementById("password").value = "";
            } finally {
                submit.disabled = false;
            }
        });
    }

    window.RecallDeskAuth = {
        api,
        bindLogout,
        requireSession: () => api("/auth/me")
    };
})();
