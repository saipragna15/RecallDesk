const $ = id => document.getElementById(id);

const api = (path, options) => window.RecallDeskAuth.api(path, options);

window.RecallDeskAuth.bindLogout($("logoutButton"));

function fillSelect(element, items) {
    element.replaceChildren();

    items.forEach(item => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.name;
        element.appendChild(option);
    });
}

async function loadCustomers() {
    const customers = await api(
        "/customers/" + $("business").value
    );

    fillSelect($("customer"), customers);
}

async function initialize() {
    $("compareButton").disabled = true;

    try {
        await window.RecallDeskAuth.requireSession();
        fillSelect(
            $("business"),
            await api("/businesses")
        );

        await loadCustomers();

    } catch (error) {
        $("compareStatus").textContent = error.message;
    } finally {
        $("compareButton").disabled = false;
    }
}

$("business").addEventListener("change", async () => {
    $("compareButton").disabled = true;
    try {
        await loadCustomers();
    } catch (error) {
        $("customer").replaceChildren();
        $("compareStatus").textContent = error.message;
    } finally {
        $("compareButton").disabled = false;
    }
});

$("compareButton").addEventListener("click", async () => {
    const message = $("question").value.trim();

    if (!message || !$("customer").value) return;

    const controls = [
        $("business"),
        $("customer"),
        $("question"),
        $("compareButton")
    ];

    controls.forEach(c => c.disabled = true);

    $("compareButton").textContent = "Comparing...";
    $("compareStatus").textContent =
        "Retrieving memories and generating both responses...";

    $("withMemory").textContent = "Processing...";
    $("withoutMemory").textContent = "Processing...";
    $("evidenceList").replaceChildren();
    $("retrievedCount").textContent = "Retrieving memories...";

    try {
        const result = await api("/compare", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                businessId: $("business").value,
                customerId: Number($("customer").value),
                message
            })
        });

        $("withMemory").textContent = result.withMemory;
        $("withoutMemory").textContent = result.withoutMemory;

        $("retrievedCount").textContent =
            result.memoryCount + " memories retrieved";

        result.memories.forEach((memory, index) => {
            const div = document.createElement("div");
            div.className = "memory-item";
            div.textContent = (index + 1) + ". " + memory;
            $("evidenceList").appendChild(div);
        });

        if (!result.memories.length) {
            $("evidenceList").textContent =
                "No relevant memories found.";
        }

        $("compareStatus").textContent =
            "Comparison completed for " + result.customer;

    } catch (error) {
        $("compareStatus").textContent = error.message;
        $("withMemory").textContent = "Request failed.";
        $("withoutMemory").textContent = "Request failed.";
        $("retrievedCount").textContent = "Unavailable";
    } finally {
        controls.forEach(c => c.disabled = false);
        $("compareButton").textContent = "Compare Intelligence";
    }
});

initialize();
