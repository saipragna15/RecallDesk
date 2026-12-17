const $ = id => document.getElementById(id);

const businessSelect = $("businessSelect");
const customerSelect = $("customerSelect");
const memoryToggle = $("memoryToggle");
const chatMessages = $("chatMessages");
const messageInput = $("messageInput");
const sendButton = $("sendButton");

let customers = [];
let busy = false;

const api = (url, options) => window.RecallDeskAuth.api(url, options);

window.RecallDeskAuth.bindLogout($("logoutButton"));

function animateCounter(element, target, suffix = "") {
    if (!element) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
        element.textContent = target + suffix;
        return;
    }

    const start = 0;
    const duration = 350;
    const startedAt = performance.now();

    element.classList.remove("counter-change");
    void element.offsetWidth;
    element.classList.add("counter-change");

    function update(now) {
        const progress = Math.min((now - startedAt) / duration, 1);
        const value = Math.round(start + (target - start) * (1 - Math.pow(1 - progress, 3)));
        element.textContent = value + suffix;
        if (progress < 1) requestAnimationFrame(update);
    }

    requestAnimationFrame(update);
}

// Display chat messages safely
function addMessage(text, type) {
    const welcome = chatMessages.querySelector(".welcome");

    if (welcome) welcome.remove();

    const div = document.createElement("div");
    div.className = "message " + type;
    div.textContent = text;

    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return div;
}

// Display retrieved memories
function showMemories(memories, enabled = true) {
    $("memoryList").replaceChildren();

    animateCounter($("memoryCount"), memories.length);
    animateCounter($("memoryBadge"), memories.length);

    if (memories.length === 0) {
        const div = document.createElement("div");
        div.className = "empty-memory";

        div.textContent = enabled
            ? "No memories retrieved for this request."
            : "Memory is disabled for this request.";

        $("memoryList").appendChild(div);
        return;
    }

    memories.forEach((memory, index) => {
        const div = document.createElement("div");
        div.className = "memory-item";
        div.style.animationDelay = (index * 0.07) + "s";
        div.textContent = (index + 1) + ". " + memory;
        $("memoryList").appendChild(div);
    });
}

// Disable controls during requests
function setBusy(value) {
    busy = value;
    businessSelect.disabled = value;
    customerSelect.disabled = value;
    memoryToggle.disabled = value;
    messageInput.disabled = value;
    sendButton.disabled = value || !customerSelect.value;
}

// Load businesses
async function loadBusinesses() {
    const businesses = await api("/businesses");

    businessSelect.replaceChildren();

    businesses.forEach(business => {
        const option = document.createElement("option");
        option.value = business.id;
        option.textContent = business.name;
        businessSelect.appendChild(option);
    });

    await loadCustomers();
}

// Load customers of selected business
async function loadCustomers() {
    customers = await api(
        "/customers/" + businessSelect.value
    );

    customerSelect.replaceChildren();

    customers.forEach(customer => {
        const option = document.createElement("option");
        option.value = customer.id;
        option.textContent = customer.name;
        customerSelect.appendChild(option);
    });

    await selectCustomer();
}

// Load selected customer profile
async function selectCustomer() {
    const customer = customers.find(
        c => String(c.id) === customerSelect.value
    );

    chatMessages.replaceChildren();
    showMemories([]);
    $("responseTime").textContent = "--";

    if (!customer) {
        $("customerName").textContent = "No customer";
        $("customerId").textContent = "--";
        $("bankId").textContent = "Not selected";
        return;
    }

    $("customerName").textContent = customer.name;
    $("customerId").textContent = "Customer #" + customer.id;
    $("avatar").textContent = customer.name.charAt(0);
    $("bankId").textContent = "Memory active for this customer";

    const history = await api(
        "/history/" +
        businessSelect.value + "/" +
        customer.id
    );

    if (history.length === 0) {
        addMessage(
            "Welcome, " + customer.name +
            "! How can I assist you today?",
            "ai"
        );
    } else {
        history.forEach(chat => {
            addMessage(chat.message, "user");
            addMessage(chat.response, "ai");
        });
    }
}

// Handle business and customer changes
async function changeSelection(action) {
    setBusy(true);

    try {
        await action();
    } catch (error) {
        addMessage(error.message, "error");
    } finally {
        setBusy(false);
    }
}

businessSelect.addEventListener("change", () => {
    changeSelection(loadCustomers);
});

customerSelect.addEventListener("change", () => {
    changeSelection(selectCustomer);
});

// Memory ON/OFF toggle
memoryToggle.addEventListener("change", () => {
    $("memoryStatus").textContent =
        memoryToggle.checked ? "Enabled" : "Disabled";

    showMemories([], memoryToggle.checked);
});

// Send chat message
$("chatForm").addEventListener("submit", async event => {
    event.preventDefault();

    const message = messageInput.value.trim();

    if (!message || busy || !customerSelect.value) return;

    const useMemory = memoryToggle.checked;

    addMessage(message, "user");
    messageInput.value = "";

    setBusy(true);
    sendButton.textContent = "Thinking...";

    const loading = document.createElement("div");
    loading.className = "message ai typing-indicator";
    loading.setAttribute("role", "status");
    loading.setAttribute("aria-label", "AI is generating a response");
    loading.innerHTML = "<span></span><span></span><span></span>";
    chatMessages.appendChild(loading);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    const startTime = performance.now();

    try {
        const result = await api("/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                businessId: businessSelect.value,
                customerId: Number(customerSelect.value),
                message,
                useMemory
            })
        });

        loading.remove();

        addMessage(result.response, "ai");
        showMemories(result.memories || [], useMemory);

        const seconds =
            (performance.now() - startTime) / 1000;

        $("responseTime").textContent =
            seconds.toFixed(2) + "s";
        $("responseTime").classList.remove("counter-change");
        void $("responseTime").offsetWidth;
        $("responseTime").classList.add("counter-change");

    } catch (error) {
        loading.remove();
        addMessage("Error: " + error.message, "error");
    } finally {
        setBusy(false);
        sendButton.textContent = "Send →";
        messageInput.focus();
    }
});

// Initialize dashboard
async function initialize() {
    setBusy(true);

    try {
        await window.RecallDeskAuth.requireSession();
        await api("/health");
        await loadBusinesses();

        $("connectionStatus").textContent = "System Online";

    } catch (error) {
        $("connectionStatus").textContent = "Connection Failed";
        $("connectionStatus").style.color = "#f87171";

        addMessage(
            "Unable to connect: " + error.message,
            "error"
        );
    } finally {
        setBusy(false);
    }
}

initialize();
