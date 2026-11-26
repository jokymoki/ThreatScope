
const API_URL = window.location.origin;
const PAGE_SIZE = 20;

let currentPage = 1;
let currentRiskLevel = "";
let searchMode = false;

let isLoadingIPs = false;
let isImporting = false;
let isResetting = false;
let hasNextPage = false;


// ========================================
// APPLICATION STATE
// ========================================

function isBusy() {
    return isLoadingIPs || isImporting || isResetting;
}


// ========================================
// API REQUESTS
// ========================================

async function fetchData(endpoint, options = {}) {
    const response = await fetch(
        `${API_URL}${endpoint}`,
        options
    );

    if (!response.ok) {
        let message = `HTTP error: ${response.status}`;

        try {
            const errorData = await response.json();

            if (typeof errorData.detail === "string") {
                message = errorData.detail;
            }
        } catch {
            // Keep default error message
        }

        const error = new Error(message);
        error.status = response.status;

        throw error;
    }

    return await response.json();
}


// ========================================
// STATISTICS
// ========================================

async function loadStats() {
    try {
        const data = await fetchData("/stats");

        document.getElementById("total-ips").textContent =
            data.total_ips;

        document.getElementById("total-checks").textContent =
            data.total_checks;

        document.getElementById("high-risk-ips").textContent =
            data.high_risk_ips;

        document.getElementById("total-imports").textContent =
            data.total_imports;

    } catch (error) {
        console.error("Failed to load statistics:", error);

        for (const id of [
            "total-ips",
            "total-checks",
            "high-risk-ips",
            "total-imports"
        ]) {
            document.getElementById(id).textContent = "—";
        }
    }
}


// ========================================
// DATE FORMATTING
// ========================================

function formatDate(value) {
    if (!value) {
        return "—";
    }

    return new Date(value).toLocaleString();
}


// ========================================
// RISK CLASSIFICATION
// ========================================

function getRiskClass(risk) {
    if (risk === null || risk === undefined) {
        return "risk-unchecked";
    }

    if (risk >= 75) {
        return "risk-high";
    }

    if (risk >= 25) {
        return "risk-medium";
    }

    return "risk-low";
}


function getRiskLabel(risk, checkedAt) {
    if (risk === null || risk === undefined) {
        return checkedAt ? "Unknown" : "Unchecked";
    }

    return `${risk}/100`;
}


// ========================================
// TABLE UTILITIES
// ========================================

function createCell(value, className = "") {
    const cell = document.createElement("td");

    cell.textContent = value ?? "—";

    if (className) {
        cell.className = className;
    }

    return cell;
}


function createRiskCell(risk, checkedAt) {
    const cell = document.createElement("td");
    const badge = document.createElement("span");

    badge.className = getRiskClass(risk);
    badge.textContent = getRiskLabel(risk, checkedAt);

    cell.appendChild(badge);

    return cell;
}


function showTableMessage(tableBody, message, columns) {
    tableBody.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = columns;
    cell.textContent = message;

    row.appendChild(cell);
    tableBody.appendChild(row);
}


// ========================================
// CONTROL STATE AND PAGINATION
// ========================================

function updatePagination() {
    const busy = isBusy();

    document.getElementById("page-number").textContent =
        searchMode ? "Search" : currentPage;

    document.getElementById("previous-page").disabled =
        busy ||
        searchMode ||
        currentPage <= 1;

    document.getElementById("next-page").disabled =
        busy ||
        searchMode ||
        !hasNextPage;

    const controls = [
        "risk-filter",
        "search-button",
        "ip-search",
        "collect-button",
        "enrichment-button",
        "reset-database-button"
    ];

    for (const id of controls) {
        document.getElementById(id).disabled = busy;
    }

    document
        .querySelectorAll("#ip-table-body button")
        .forEach(button => {
            button.disabled = busy;
        });

    updateResetModalState();
}


// ========================================
// RENDER IP TABLE
// ========================================

function renderIPTable(ips) {
    const tableBody =
        document.getElementById("ip-table-body");

    tableBody.replaceChildren();

    if (ips.length === 0) {
        showTableMessage(
            tableBody,
            "No IP addresses found",
            5
        );

        return;
    }

    for (const item of ips) {
        const row = document.createElement("tr");

        row.appendChild(createCell(item.id));
        row.appendChild(createCell(item.ip));

        row.appendChild(
            createRiskCell(
                item.risk,
                item.checked_at
            )
        );

        row.appendChild(
            createCell(formatDate(item.checked_at))
        );

        const detailsCell = document.createElement("td");
        const detailsButton = document.createElement("button");

        detailsButton.textContent = "View";
        detailsButton.type = "button";
        detailsButton.disabled = isBusy();

        detailsButton.addEventListener("click", () => {
            if (!isBusy()) {
                showIPDetails(item.ip);
            }
        });

        detailsCell.appendChild(detailsButton);
        row.appendChild(detailsCell);

        tableBody.appendChild(row);
    }
}


// ========================================
// LOAD IP ADDRESSES
// ========================================

async function loadIPs() {
    if (isLoadingIPs) {
        return;
    }

    isLoadingIPs = true;
    searchMode = false;

    updatePagination();

    const tableBody =
        document.getElementById("ip-table-body");

    showTableMessage(
        tableBody,
        "Loading IP addresses...",
        5
    );

    try {
        let ips = [];

        while (true) {
            const offset = (currentPage - 1) * PAGE_SIZE;

            const params = new URLSearchParams({
                limit: PAGE_SIZE + 1,
                offset: offset
            });

            if (currentRiskLevel) {
                params.set(
                    "risk_level",
                    currentRiskLevel
                );
            }

            ips = await fetchData(`/ips?${params}`);

            if (ips.length > 0 || currentPage === 1) {
                break;
            }

            currentPage--;
        }

        hasNextPage = ips.length > PAGE_SIZE;

        renderIPTable(
            ips.slice(0, PAGE_SIZE)
        );

    } catch (error) {
        console.error("Failed to load IP addresses:", error);

        hasNextPage = false;

        showTableMessage(
            tableBody,
            `Failed to load IP addresses: ${error.message}`,
            5
        );

    } finally {
        isLoadingIPs = false;
        updatePagination();
    }
}


// ========================================
// SEARCH IP ADDRESS
// ========================================

async function searchIP() {
    if (isBusy()) {
        return;
    }

    const searchInput =
        document.getElementById("ip-search");

    const ip = searchInput.value.trim();

    if (!ip) {
        searchMode = false;
        currentPage = 1;

        await loadIPs();
        return;
    }

    isLoadingIPs = true;
    searchMode = true;
    currentRiskLevel = "";

    document.getElementById("risk-filter").value = "";

    updatePagination();

    const tableBody =
        document.getElementById("ip-table-body");

    showTableMessage(
        tableBody,
        "Searching IP address...",
        5
    );

    try {
        const encodedIP = encodeURIComponent(ip);

        const data = await fetchData(
            `/ips/${encodedIP}`
        );

        const history = await fetchData(
            `/ips/${encodedIP}/history`
        );

        const latest = history[0] ?? null;

        const result = {
            id: data.id,
            ip: data.ip,
            risk: latest ? latest.risk : null,
            checked_at: latest ? latest.checked_at : null
        };

        renderIPTable([result]);

    } catch (error) {
        let message = error.message;

        if (error.status === 404) {
            message =
                "IP address not found in the database";
        }

        if (error.status === 422) {
            message = "Invalid IP address";
        }

        showTableMessage(
            tableBody,
            message,
            5
        );

    } finally {
        isLoadingIPs = false;
        hasNextPage = false;

        updatePagination();
    }
}


// ========================================
// IP HISTORY MODAL
// ========================================

function createHistoryModal() {
    const dialog = document.createElement("dialog");

    dialog.id = "ip-history-modal";

    document.body.appendChild(dialog);

    return dialog;
}


async function showIPDetails(ip) {
    if (isBusy()) {
        return;
    }

    let dialog =
        document.getElementById("ip-history-modal");

    if (!dialog) {
        dialog = createHistoryModal();
    }

    dialog.replaceChildren();

    const title = document.createElement("h2");
    title.textContent = `IP Intelligence: ${ip}`;

    const closeButton =
        document.createElement("button");

    closeButton.textContent = "Close";
    closeButton.type = "button";
    closeButton.className = "secondary-button";

    closeButton.addEventListener("click", () => {
        dialog.close();
    });

    const content = document.createElement("div");

    content.textContent = "Loading IP history...";

    dialog.append(
        title,
        closeButton,
        content
    );

    if (!dialog.open) {
        dialog.showModal();
    }

    try {
        const history = await fetchData(
            `/ips/${encodeURIComponent(ip)}/history`
        );

        content.replaceChildren();

        if (history.length === 0) {
            content.textContent =
                "No reputation checks available for this IP.";

            return;
        }

        const table = document.createElement("table");
        const thead = document.createElement("thead");
        const headerRow = document.createElement("tr");

        for (const name of [
            "Source",
            "Risk Score",
            "Reports",
            "Checked At"
        ]) {
            const th = document.createElement("th");

            th.textContent = name;

            headerRow.appendChild(th);
        }

        thead.appendChild(headerRow);

        const tbody = document.createElement("tbody");

        for (const item of history) {
            const row = document.createElement("tr");

            row.appendChild(
                createCell(item.source)
            );

            row.appendChild(
                createRiskCell(
                    item.risk,
                    item.checked_at
                )
            );

            row.appendChild(
                createCell(item.reports)
            );

            row.appendChild(
                createCell(formatDate(item.checked_at))
            );

            tbody.appendChild(row);
        }

        table.append(thead, tbody);
        content.appendChild(table);

    } catch (error) {
        content.textContent =
            `Failed to load IP history: ${error.message}`;
    }
}


// ========================================
// IMPORT HISTORY
// ========================================

async function loadImports() {
    const tableBody =
        document.getElementById("imports-table-body");

    showTableMessage(
        tableBody,
        "Loading imports...",
        6
    );

    try {
        const imports = await fetchData("/imports");

        tableBody.replaceChildren();

        if (imports.length === 0) {
            showTableMessage(
                tableBody,
                "No import history",
                6
            );

            return;
        }

        for (const item of imports) {
            const row = document.createElement("tr");

            row.appendChild(createCell(item.id));
            row.appendChild(createCell(item.source));

            row.appendChild(
                createCell(
                    item.status,
                    `status-${item.status}`
                )
            );

            row.appendChild(
                createCell(item.records_imported)
            );

            row.appendChild(
                createCell(formatDate(item.started_at))
            );

            row.appendChild(
                createCell(formatDate(item.finished_at))
            );

            tableBody.appendChild(row);
        }

    } catch (error) {
        console.error("Failed to load imports:", error);

        showTableMessage(
            tableBody,
            "Failed to load import history",
            6
        );
    }
}


// ========================================
// NOTIFICATIONS
// ========================================

function showNotification(message, type = "success") {
    let container =
        document.getElementById("notification-container");

    if (!container) {
        container = document.createElement("div");

        container.id = "notification-container";

        document.body.appendChild(container);
    }

    const notification =
        document.createElement("div");

    notification.className =
        `notification notification-${type}`;

    notification.textContent = message;

    notification.setAttribute(
        "role",
        type === "error" ? "alert" : "status"
    );

    container.appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 6000);
}


// ========================================
// REFRESH DASHBOARD
// ========================================

async function refreshDashboard(resetFilters = false) {
    currentPage = 1;
    searchMode = false;
    hasNextPage = false;

    document.getElementById("ip-search").value = "";

    if (resetFilters) {
        currentRiskLevel = "";

        document.getElementById("risk-filter").value = "";
    }

    await Promise.all([
        loadStats(),
        loadIPs(),
        loadImports()
    ]);
}


// ========================================
// IMPORT OPERATIONS
// ========================================

async function runImport(endpoint, buttonId, loadingText) {
    if (isBusy()) {
        return;
    }

    isImporting = true;

    const button = document.getElementById(buttonId);
    const originalText = button.textContent;

    button.textContent = loadingText;

    updatePagination();

    try {
        const result = await fetchData(endpoint, {
            method: "POST"
        });

        if (result.status === "success") {
            showNotification(
                `${result.source}: ${result.records_imported} records imported`,
                "success"
            );

        } else if (result.status === "skipped") {
            showNotification(
                `${result.source}: no IP addresses to process`,
                "info"
            );

        } else {
            showNotification(
                `${result.source}: operation failed`,
                "error"
            );
        }

    } catch (error) {
        console.error("Import failed:", error);

        showNotification(
            `Import failed: ${error.message}`,
            "error"
        );

    } finally {
        try {
            await refreshDashboard();

        } finally {
            isImporting = false;

            button.textContent = originalText;

            updatePagination();
        }
    }
}


// ========================================
// DSHIELD COLLECTOR
// ========================================

async function collectIPs() {
    await runImport(
        "/imports/dshield",
        "collect-button",
        "Collecting..."
    );
}


// ========================================
// ABUSEIPDB ENRICHMENT
// ========================================

async function runEnrichment() {
    if (isBusy()) {
        return;
    }

    const input = prompt(
        "How many IP addresses should be checked? (1–50)",
        "5"
    );

    if (input === null) {
        return;
    }

    const limit = Number(input);

    if (
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 50
    ) {
        showNotification(
            "Enter an integer between 1 and 50",
            "error"
        );

        return;
    }

    await runImport(
        `/enrichment/abuseipdb?limit=${limit}`,
        "enrichment-button",
        "Checking IPs..."
    );
}


// ========================================
// DATABASE RESET MODAL
// ========================================

function updateResetModalState() {
    const input = document.getElementById(
        "reset-confirmation-input"
    );

    const confirmButton = document.getElementById(
        "confirm-reset-button"
    );

    const cancelButton = document.getElementById(
        "cancel-reset-button"
    );

    const closeButton = document.getElementById(
        "close-reset-modal"
    );

    confirmButton.disabled =
        isBusy() ||
        input.value !== "RESET";

    input.disabled = isResetting;
    cancelButton.disabled = isResetting;
    closeButton.disabled = isResetting;
}


function openResetModal() {
    if (isBusy()) {
        return;
    }

    const dialog = document.getElementById(
        "reset-database-modal"
    );

    const input = document.getElementById(
        "reset-confirmation-input"
    );

    input.value = "";

    updateResetModalState();

    if (!dialog.open) {
        dialog.showModal();
    }

    input.focus();
}


function closeResetModal() {
    if (isResetting) {
        return;
    }

    const dialog = document.getElementById(
        "reset-database-modal"
    );

    if (dialog.open) {
        dialog.close();
    }

    document.getElementById(
        "reset-confirmation-input"
    ).value = "";

    updateResetModalState();
}


// ========================================
// DATABASE RESET OPERATION
// ========================================

async function resetDatabase() {
    if (isBusy()) {
        return;
    }

    const dialog = document.getElementById(
        "reset-database-modal"
    );

    const input = document.getElementById(
        "reset-confirmation-input"
    );

    if (!dialog.open || input.value !== "RESET") {
        return;
    }

    const confirmButton = document.getElementById(
        "confirm-reset-button"
    );

    const resetButton = document.getElementById(
        "reset-database-button"
    );

    const originalConfirmText = confirmButton.textContent;
    const originalResetText = resetButton.textContent;

    isResetting = true;

    confirmButton.textContent = "Deleting...";
    resetButton.textContent = "Resetting...";

    updatePagination();

    let resetSucceeded = false;
    let notificationMessage = "";
    let notificationType = "success";

    try {
        const params = new URLSearchParams({
            confirm: input.value
        });

        const result = await fetchData(
            `/database/reset?${params}`,
            {
                method: "DELETE"
            }
        );

        if (result.status !== "success") {
            throw new Error(
                result.message || "Database reset failed"
            );
        }

        resetSucceeded = true;

        notificationMessage =
            "Database successfully reset";

        dialog.close();

        await refreshDashboard(true);

    } catch (error) {
        console.error("Database reset failed:", error);

        notificationMessage =
            `Reset could not be confirmed: ${error.message}`;

        notificationType = "error";

        if (dialog.open) {
            dialog.close();
        }

        await refreshDashboard();

    } finally {
        isResetting = false;

        confirmButton.textContent = originalConfirmText;
        resetButton.textContent = originalResetText;

        input.value = "";

        updatePagination();
    }

    if (resetSucceeded) {
        showNotification(
            "Database successfully reset",
            "success"
        );
    } else {
        showNotification(
            notificationMessage,
            notificationType
        );
    }
}


// ========================================
// DATABASE RESET EVENT LISTENERS
// ========================================

function initializeResetEvents() {
    const dialog = document.getElementById(
        "reset-database-modal"
    );

    const input = document.getElementById(
        "reset-confirmation-input"
    );

    document
        .getElementById("reset-database-button")
        .addEventListener("click", openResetModal);

    document
        .getElementById("close-reset-modal")
        .addEventListener("click", closeResetModal);

    document
        .getElementById("cancel-reset-button")
        .addEventListener("click", closeResetModal);

    document
        .getElementById("confirm-reset-button")
        .addEventListener("click", resetDatabase);

    input.addEventListener(
        "input",
        updateResetModalState
    );

    dialog.addEventListener("cancel", (event) => {
        event.preventDefault();

        if (!isResetting) {
            closeResetModal();
        }
    });

    dialog.addEventListener("close", () => {
        input.value = "";
        updateResetModalState();
    });
}


// ========================================
// GENERAL EVENT LISTENERS
// ========================================

function initializeEvents() {
    document
        .getElementById("risk-filter")
        .addEventListener("change", async (event) => {
            if (isBusy()) {
                return;
            }

            currentRiskLevel = event.target.value;
            currentPage = 1;
            searchMode = false;

            document.getElementById("ip-search").value = "";

            await loadIPs();
        });

    document
        .getElementById("previous-page")
        .addEventListener("click", async () => {
            if (currentPage > 1 && !isBusy()) {
                currentPage--;

                await loadIPs();
            }
        });

    document
        .getElementById("next-page")
        .addEventListener("click", async () => {
            if (hasNextPage && !isBusy()) {
                currentPage++;

                await loadIPs();
            }
        });

    document
        .getElementById("search-button")
        .addEventListener("click", searchIP);

    document
        .getElementById("ip-search")
        .addEventListener("keydown", async (event) => {
            if (event.key === "Enter") {
                await searchIP();
            }
        });

    document
        .getElementById("collect-button")
        .addEventListener("click", collectIPs);

    document
        .getElementById("enrichment-button")
        .addEventListener("click", runEnrichment);

    initializeResetEvents();
}


// ========================================
// APPLICATION INITIALIZATION
// ========================================

async function initializeApp() {
    currentRiskLevel = "";
    currentPage = 1;

    document.getElementById("risk-filter").value = "";
    document.getElementById("ip-search").value = "";

    initializeEvents();
    updatePagination();

    await refreshDashboard();
}


document.addEventListener(
    "DOMContentLoaded",
    initializeApp
);
