
const API_URL = window.location.origin;
const PAGE_SIZE = 20;

const COLORS = {
    accent: "#38bdf8",
    success: "#4ade80",
    warning: "#fbbf24",
    danger: "#f87171",
    unknown: "#a78bfa",
    unchecked: "#64748b",
    text: "#e2e8f0",
    secondary: "#94a3b8",
    grid: "#263449",
    surface: "#111b2e",
    background: "#0b1120"
};

const charts = {};

let currentPage = 1;
let currentRiskLevel = "";
let currentDays = 7;
let currentTopLimit = 10;

let hasNextPage = false;
let searchMode = false;

let apiOnline = false;
let apiKeyConfigured = false;
let configurationAvailable = false;
let configurationRevision = 0;

let isRefreshing = false;
let isLoadingIPs = false;
let isLoadingAnalytics = false;
let isImporting = false;
let isResetting = false;
let isSavingSettings = false;
let isLoadingSettings = false;

let historyRequestId = 0;


/* ========================================
   GENERAL UTILITIES
======================================== */

function $(id) {
    return document.getElementById(id);
}


function isBusy() {
    return (
        isRefreshing ||
        isLoadingIPs ||
        isLoadingAnalytics ||
        isImporting ||
        isResetting ||
        isSavingSettings
    );
}


function formatDate(value) {

    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleString();
}


function formatShortDate(value) {

    const date = new Date(`${value}T00:00:00`);

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short"
    });
}


function formatNumber(value) {

    if (value === null || value === undefined) {
        return "—";
    }

    return Number(value).toLocaleString("en-US");
}


function setDisabled(id, disabled) {

    const element = $(id);

    if (element) {
        element.disabled = Boolean(disabled);
    }
}


async function fetchData(endpoint, options = {}) {

    const response = await fetch(
        `${API_URL}${endpoint}`,
        {
            cache: "no-store",
            ...options
        }
    );

    if (!response.ok) {

        let message = `HTTP error: ${response.status}`;

        try {

            const data = await response.json();

            if (typeof data.detail === "string") {
                message = data.detail;
            }

        } catch {
            // Use the default HTTP error message.
        }

        const error = new Error(message);

        error.status = response.status;

        throw error;
    }

    return await response.json();
}


function showNotification(message, type = "info") {

    const notification = document.createElement("div");

    notification.className =
        `notification notification-${type}`;

    notification.textContent = message;

    $("notification-container").appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 6000);
}


function setButtonLoading(button, loading, text) {

    if (!button) {
        return;
    }

    button.replaceChildren();

    if (loading) {

        const spinner = document.createElement("span");

        spinner.className = "loading-spinner";

        button.appendChild(spinner);
    }

    const label = document.createElement("span");

    label.textContent = text;

    button.appendChild(label);
}


function createCell(row, value, className = "") {

    const cell = document.createElement("td");

    cell.textContent =
        value === null || value === undefined
            ? "—"
            : String(value);

    if (className) {
        cell.className = className;
    }

    row.appendChild(cell);

    return cell;
}


function showTableMessage(body, message, colspan, error = false) {

    body.replaceChildren();

    const row = document.createElement("tr");

    const cell = document.createElement("td");

    cell.colSpan = colspan;
    cell.textContent = message;

    cell.className = error
        ? "table-message error"
        : "table-message";

    row.appendChild(cell);

    body.appendChild(row);
}


/* ========================================
   RISK UTILITIES
======================================== */

function getRiskClass(risk, checkedAt = null) {

    if (risk === null || risk === undefined) {

        return checkedAt
            ? "unknown"
            : "unchecked";
    }

    if (risk >= 75) {
        return "high";
    }

    if (risk >= 25) {
        return "medium";
    }

    return "low";
}


function getRiskLabel(risk, checkedAt = null) {

    if (risk === null || risk === undefined) {

        return checkedAt
            ? "Unknown"
            : "Unchecked";
    }

    return `${risk}/100`;
}


function getRiskColor(risk) {

    if (risk === null || risk === undefined) {
        return COLORS.unknown;
    }

    if (risk >= 75) {
        return COLORS.danger;
    }

    if (risk >= 25) {
        return COLORS.warning;
    }

    return COLORS.success;
}


function createRiskCell(row, risk, checkedAt) {

    const cell = document.createElement("td");

    const badge = document.createElement("span");

    badge.className =
        `risk-badge risk-${getRiskClass(risk, checkedAt)}`;

    badge.textContent = getRiskLabel(risk, checkedAt);

    cell.appendChild(badge);

    row.appendChild(cell);
}


/* ========================================
   SYSTEM STATUS
======================================== */

async function checkSystemStatus() {

    const status = $("system-status");

    const text = $("system-status-text");

    try {

        const data = await fetchData("/health");

        apiOnline = data.status === "ok";

    } catch {

        apiOnline = false;
    }

    status.classList.toggle("online", apiOnline);

    status.classList.toggle("offline", !apiOnline);

    text.textContent = apiOnline
        ? "API Online"
        : "API Offline";

    if (!apiOnline) {

        configurationAvailable = false;

        updateIntegrationUI();
    }

    updateControls();

    return apiOnline;
}


/* ========================================
   ABUSEIPDB SETTINGS
======================================== */

function updateIntegrationUI() {

    const indicator = $("settings-indicator");

    const status = $("api-key-status");

    const notice = $("integration-notice");

    const title = $("integration-notice-title");

    const text = $("integration-notice-text");

    indicator.classList.remove(
        "configured",
        "unavailable"
    );

    notice.classList.remove(
        "configured",
        "unavailable"
    );

    if (!configurationAvailable) {

        indicator.classList.add("unavailable");

        indicator.title = "Configuration unavailable";

        status.className =
            "status-badge status-neutral";

        status.textContent = "Unavailable";

        notice.classList.add("unavailable");

        title.textContent =
            "AbuseIPDB configuration unavailable";

        text.textContent =
            "Unable to determine the current API key status.";

    } else if (apiKeyConfigured) {

        indicator.classList.add("configured");

        indicator.title = "AbuseIPDB configured";

        status.className =
            "status-badge status-success";

        status.textContent = "Configured";

        notice.classList.add("configured");

        title.textContent =
            "AbuseIPDB integration is configured";

        text.textContent =
            "IP reputation checks are enabled.";

    } else {

        indicator.title = "AbuseIPDB not configured";

        status.className =
            "status-badge status-warning";

        status.textContent = "Not configured";

        title.textContent =
            "AbuseIPDB integration is not configured";

        text.textContent =
            "Add your API key to enable reputation checks.";
    }

    $("configure-integration-button").textContent =
        apiKeyConfigured && configurationAvailable
            ? "Manage"
            : "Configure";

    updateControls();
}


async function loadSettingsStatus() {

    if (isSavingSettings || isLoadingSettings) {
        return;
    }

    isLoadingSettings = true;

    const revision = configurationRevision;

    updateControls();

    try {

        const result = await fetchData(
            "/settings/abuseipdb"
        );

        if (revision !== configurationRevision) {
            return;
        }

        apiKeyConfigured = result.configured === true;

        configurationAvailable = true;

    } catch {

        if (revision === configurationRevision) {

            configurationAvailable = false;
        }

    } finally {

        isLoadingSettings = false;

        updateIntegrationUI();
    }
}


function showSettingsMessage(message, type = "info") {

    const element = $("settings-message");

    element.textContent = message;

    element.className = `settings-message ${type}`;

    element.hidden = false;
}


function clearSettingsMessage() {

    const element = $("settings-message");

    element.textContent = "";

    element.className = "settings-message";

    element.hidden = true;
}


function clearAPIKeyInput() {

    const input = $("api-key-input");

    input.value = "";

    input.type = "password";

    const button = $("toggle-api-key-visibility");

    button.textContent = "Show";

    button.setAttribute("aria-pressed", "false");

    updateControls();
}


async function openSettingsModal() {

    if (isBusy()) {
        return;
    }

    const modal = $("settings-modal");

    if (modal.open) {
        return;
    }

    clearAPIKeyInput();

    clearSettingsMessage();

    modal.showModal();

    await loadSettingsStatus();
}


function closeSettingsModal() {

    if (isSavingSettings) {
        return;
    }

    const modal = $("settings-modal");

    if (modal.open) {
        modal.close();
    }
}


function toggleAPIKeyVisibility() {

    const input = $("api-key-input");

    const button = $("toggle-api-key-visibility");

    const shouldShow = input.type === "password";

    input.type = shouldShow
        ? "text"
        : "password";

    button.textContent = shouldShow
        ? "Hide"
        : "Show";

    button.setAttribute(
        "aria-pressed",
        String(shouldShow)
    );
}


async function saveAPIKey(event) {

    event.preventDefault();

    if (isBusy() || isLoadingSettings) {
        return;
    }

    const input = $("api-key-input");

    const apiKey = input.value.trim();

    if (!apiKey) {

        showSettingsMessage(
            "API key cannot be empty.",
            "error"
        );

        return;
    }

    isSavingSettings = true;

    configurationRevision += 1;

    clearSettingsMessage();

    setButtonLoading(
        $("save-api-key-button"),
        true,
        "Verifying..."
    );

    updateControls();

    try {

        const result = await fetchData(
            "/settings/abuseipdb",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    api_key: apiKey
                })
            }
        );

        apiKeyConfigured = result.configured === true;

        configurationAvailable = true;

        if (!apiKeyConfigured) {
            throw new Error(
                "API key configuration could not be confirmed."
            );
        }

        showSettingsMessage(
            "API key successfully verified and configured.",
            "success"
        );

        showNotification(
            "AbuseIPDB integration configured.",
            "success"
        );

    } catch (error) {

        if (
            !error.status ||
            error.status >= 500
        ) {
            configurationAvailable = false;
        }

        showSettingsMessage(
            error.message,
            "error"
        );

    } finally {

        isSavingSettings = false;

        clearAPIKeyInput();

        setButtonLoading(
            $("save-api-key-button"),
            false,
            "Verify & Save"
        );

        updateIntegrationUI();

        await loadSettingsStatus();
    }
}


async function removeAPIKey() {

    if (
        isBusy() ||
        isLoadingSettings ||
        !apiKeyConfigured ||
        !configurationAvailable
    ) {
        return;
    }

    isSavingSettings = true;

    configurationRevision += 1;

    clearSettingsMessage();

    setButtonLoading(
        $("remove-api-key-button"),
        true,
        "Removing..."
    );

    updateControls();

    try {

        const result = await fetchData(
            "/settings/abuseipdb",
            {
                method: "DELETE"
            }
        );

        apiKeyConfigured = result.configured === true;

        configurationAvailable = true;

        if (apiKeyConfigured) {
            throw new Error(
                "API key removal could not be confirmed."
            );
        }

        showSettingsMessage(
            "API key removed successfully.",
            "success"
        );

        showNotification(
            "AbuseIPDB API key removed.",
            "success"
        );

    } catch (error) {

        configurationAvailable = false;

        showSettingsMessage(
            error.message,
            "error"
        );

    } finally {

        isSavingSettings = false;

        clearAPIKeyInput();

        setButtonLoading(
            $("remove-api-key-button"),
            false,
            "Remove Key"
        );

        updateIntegrationUI();

        await loadSettingsStatus();
    }
}


function initializeSettingsEvents() {

    $("settings-button").addEventListener(
        "click",
        openSettingsModal
    );

    $("configure-integration-button").addEventListener(
        "click",
        openSettingsModal
    );

    $("close-settings-modal").addEventListener(
        "click",
        closeSettingsModal
    );

    $("settings-done-button").addEventListener(
        "click",
        closeSettingsModal
    );

    $("toggle-api-key-visibility").addEventListener(
        "click",
        toggleAPIKeyVisibility
    );

    $("api-key-input").addEventListener(
        "input",
        updateControls
    );

    $("api-key-form").addEventListener(
        "submit",
        saveAPIKey
    );

    $("remove-api-key-button").addEventListener(
        "click",
        removeAPIKey
    );

    $("settings-modal").addEventListener(
        "cancel",
        event => {

            event.preventDefault();

            closeSettingsModal();
        }
    );

    $("settings-modal").addEventListener(
        "close",
        () => {

            clearAPIKeyInput();

            clearSettingsMessage();
        }
    );
}


/* ========================================
   UI CONTROL STATE
======================================== */

function updateControls() {

    const busy = isBusy();

    setDisabled("collect-button", busy || !apiOnline);

    setDisabled(
        "enrichment-button",
        busy ||
        !apiOnline ||
        !configurationAvailable ||
        !apiKeyConfigured
    );

    setDisabled(
        "reset-database-button",
        busy || !apiOnline
    );

    setDisabled("search-button", busy);

    setDisabled("ip-search", busy);

    setDisabled("risk-filter", busy);

    setDisabled(
        "previous-page",
        busy || searchMode || currentPage <= 1
    );

    setDisabled(
        "next-page",
        busy || searchMode || !hasNextPage
    );

    setDisabled(
        "refresh-analytics-button",
        busy
    );

    setDisabled("top-reported-limit", busy);

    setDisabled("settings-button", busy);

    setDisabled(
        "configure-integration-button",
        busy
    );

    document
        .querySelectorAll(".period-button, .table-action")
        .forEach(button => {
            button.disabled = busy;
        });

    setDisabled(
        "save-api-key-button",
        busy ||
        isLoadingSettings ||
        !apiOnline ||
        !$("api-key-input").value.trim()
    );

    setDisabled(
        "remove-api-key-button",
        busy ||
        isLoadingSettings ||
        !apiOnline ||
        !configurationAvailable ||
        !apiKeyConfigured
    );

    setDisabled(
        "api-key-input",
        isSavingSettings
    );

    setDisabled(
        "toggle-api-key-visibility",
        isSavingSettings
    );

    setDisabled(
        "close-settings-modal",
        isSavingSettings
    );

    setDisabled(
        "settings-done-button",
        isSavingSettings
    );

    updateResetModalState();
}


/* ========================================
   DASHBOARD STATISTICS
======================================== */

async function loadStats() {

    try {

        const data = await fetchData("/stats");

        $("total-ips").textContent =
            formatNumber(data.total_ips);

        $("total-checks").textContent =
            formatNumber(data.total_checks);

        $("high-risk-ips").textContent =
            formatNumber(data.high_risk_ips);

        $("total-imports").textContent =
            formatNumber(data.total_imports);

        $("last-updated").textContent =
            `Updated: ${new Date().toLocaleTimeString()}`;

    } catch {

        [
            "total-ips",
            "total-checks",
            "high-risk-ips",
            "total-imports"
        ].forEach(id => {
            $(id).textContent = "—";
        });

        $("last-updated").textContent =
            "Statistics unavailable";
    }
}


/* ========================================
   CHART UTILITIES
======================================== */

function configureChartJS() {

    if (typeof Chart === "undefined") {

        console.warn("Chart.js could not be loaded.");

        return;
    }

    Chart.defaults.color = COLORS.secondary;

    Chart.defaults.borderColor = COLORS.grid;

    Chart.defaults.font.family =
        'Inter, "Segoe UI", Arial, sans-serif';

    Chart.defaults.font.size = 11;

    if (
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches
    ) {
        Chart.defaults.animation = false;
    } else {
        Chart.defaults.animation.duration = 350;
    }
}


function destroyChart(id) {

    if (charts[id]) {

        charts[id].destroy();

        delete charts[id];
    }
}


function showChartMessage(name, message, error = false) {

    const chartId = `${name}-chart`;

    destroyChart(chartId);

    const canvas = $(chartId);

    const element = $(`${name}-message`);

    if (canvas) {

        canvas.parentElement.hidden = true;
    }

    if (element) {

        element.textContent = message;

        element.classList.toggle("error", error);

        element.hidden = false;
    }
}


function hideChartMessage(name) {

    const canvas = $(`${name}-chart`);

    const message = $(`${name}-message`);

    if (canvas) {

        canvas.parentElement.hidden = false;
    }

    if (message) {

        message.hidden = true;
    }
}


function createChart(id, config) {

    if (typeof Chart === "undefined") {

        throw new Error("Chart.js could not be loaded");
    }

    destroyChart(id);

    const canvas = $(id);

    if (!canvas) {

        throw new Error("Chart canvas is unavailable");
    }

    charts[id] = new Chart(
        canvas.getContext("2d"),
        config
    );

    return charts[id];
}


function renderChart(name, config) {

    hideChartMessage(name);

    createChart(`${name}-chart`, config);
}


function baseChartOptions(showLegend = false) {

    return {
        responsive: true,
        maintainAspectRatio: false,

        interaction: {
            mode: "index",
            intersect: false
        },

        plugins: {

            legend: {
                display: showLegend,
                position: "bottom",

                labels: {
                    color: COLORS.secondary,
                    usePointStyle: true,
                    padding: 18
                }
            },

            tooltip: {
                backgroundColor: COLORS.background,
                titleColor: COLORS.text,
                bodyColor: COLORS.text,
                borderColor: COLORS.grid,
                borderWidth: 1,
                padding: 12
            }
        }
    };
}


function categoryAxis() {

    return {
        grid: {
            display: false
        },

        ticks: {
            color: COLORS.secondary,
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 10
        }
    };
}


function numericAxis(maximum = undefined) {

    const axis = {
        beginAtZero: true,

        grid: {
            color: COLORS.grid
        },

        ticks: {
            color: COLORS.secondary,
            precision: 0
        }
    };

    if (maximum !== undefined) {
        axis.max = maximum;
    }

    return axis;
}


/* ========================================
   RISK DISTRIBUTION
======================================== */

async function loadRiskDistribution() {

    const data = await fetchData(
        "/analytics/risk-distribution"
    );

    const categories = [
        {
            label: "High Risk",
            key: "high",
            color: COLORS.danger
        },
        {
            label: "Medium Risk",
            key: "medium",
            color: COLORS.warning
        },
        {
            label: "Low Risk",
            key: "low",
            color: COLORS.success
        },
        {
            label: "Unchecked",
            key: "unchecked",
            color: COLORS.unchecked
        },
        {
            label: "Unknown",
            key: "unknown",
            color: COLORS.unknown
        }
    ];

    const values = categories.map(
        category => Number(data[category.key] || 0)
    );

    const total = values.reduce(
        (sum, value) => sum + value,
        0
    );

    if (total === 0) {

        showChartMessage(
            "risk-distribution",
            "No IP addresses collected yet."
        );

        return;
    }

    const options = baseChartOptions(true);

    options.cutout = "72%";

    options.interaction = {
        mode: "nearest",
        intersect: true
    };

    options.plugins.tooltip.callbacks = {

        label(context) {

            const value = Number(context.raw);

            const percent = (
                value / total * 100
            ).toFixed(1);

            return (
                `${context.label}: ${value} (${percent}%)`
            );
        }
    };

    options.onClick = (event, elements) => {

        if (!elements.length || isBusy()) {
            return;
        }

        const category =
            categories[elements[0].index];

        if (category.key === "unknown") {

            showNotification(
                "The Unknown category has no dedicated filter.",
                "info"
            );

            return;
        }

        currentRiskLevel = category.key;

        currentPage = 1;

        searchMode = false;

        $("risk-filter").value = category.key;

        $("ip-search").value = "";

        loadIPs();

        $("intelligence").scrollIntoView({
            behavior: "smooth"
        });
    };

    const centerTextPlugin = {

        id: "centerText",

        afterDraw(chart) {

            const arc =
                chart.getDatasetMeta(0).data[0];

            if (!arc) {
                return;
            }

            const ctx = chart.ctx;

            ctx.save();

            ctx.textAlign = "center";

            ctx.textBaseline = "middle";

            ctx.fillStyle = COLORS.text;

            ctx.font =
                'bold 30px "Segoe UI", Arial';

            ctx.fillText(
                formatNumber(total),
                arc.x,
                arc.y - 10
            );

            ctx.fillStyle = COLORS.secondary;

            ctx.font = '12px "Segoe UI", Arial';

            ctx.fillText(
                "Total IPs",
                arc.x,
                arc.y + 17
            );

            ctx.restore();
        }
    };

    renderChart(
        "risk-distribution",
        {
            type: "doughnut",

            data: {
                labels: categories.map(
                    item => item.label
                ),

                datasets: [{
                    data: values,

                    backgroundColor: categories.map(
                        item => item.color
                    ),

                    borderColor: COLORS.surface,
                    borderWidth: 3,
                    hoverOffset: 7
                }]
            },

            options,

            plugins: [centerTextPlugin]
        }
    );
}


/* ========================================
   RISK HISTOGRAM
======================================== */

async function loadRiskHistogram() {

    const data = await fetchData(
        "/analytics/risk-histogram"
    );

    if (
        !data.length ||
        !data.some(item => Number(item.count) > 0)
    ) {

        showChartMessage(
            "risk-histogram",
            "No reputation scores available yet."
        );

        return;
    }

    const colors = data.map(item => {

        const lowerBound = Number(
            item.range.split("-")[0]
        );

        if (lowerBound >= 80) {
            return COLORS.danger;
        }

        if (lowerBound >= 30 && lowerBound < 70) {
            return COLORS.warning;
        }

        if (lowerBound < 20) {
            return COLORS.success;
        }

        return COLORS.accent;
    });

    const options = baseChartOptions();

    options.scales = {
        x: categoryAxis(),
        y: numericAxis()
    };

    options.scales.x.title = {
        display: true,
        text: "Risk score range"
    };

    options.scales.y.title = {
        display: true,
        text: "IP addresses"
    };

    renderChart(
        "risk-histogram",
        {
            type: "bar",

            data: {
                labels: data.map(
                    item => item.range
                ),

                datasets: [{
                    label: "IP Addresses",

                    data: data.map(
                        item => Number(item.count)
                    ),

                    backgroundColor: colors,
                    borderRadius: 5,
                    maxBarThickness: 55
                }]
            },

            options
        }
    );
}


/* ========================================
   CHECK ACTIVITY
======================================== */

async function loadCheckActivity() {

    const data = await fetchData(
        `/analytics/check-activity?days=${currentDays}`
    );

    $("check-activity-period").textContent =
        `Last ${currentDays} days`;

    if (!data.length) {

        showChartMessage(
            "check-activity",
            "No activity data available."
        );

        return;
    }

    const options = baseChartOptions();

    options.scales = {
        x: categoryAxis(),
        y: numericAxis()
    };

    renderChart(
        "check-activity",
        {
            type: "line",

            data: {
                labels: data.map(
                    item => formatShortDate(item.date)
                ),

                datasets: [{
                    label: "Reputation Checks",

                    data: data.map(
                        item => Number(item.count)
                    ),

                    borderColor: COLORS.accent,

                    backgroundColor:
                        "rgba(56, 189, 248, 0.10)",

                    fill: true,
                    tension: 0,
                    borderWidth: 2,

                    pointRadius:
                        currentDays <= 30 ? 3 : 0,

                    pointHoverRadius: 5
                }]
            },

            options
        }
    );
}


/* ========================================
   IMPORT ACTIVITY
======================================== */

async function loadImportActivity() {

    const data = await fetchData(
        `/analytics/import-activity?days=${currentDays}`
    );

    $("import-activity-period").textContent =
        `Last ${currentDays} days`;

    if (!data.length) {

        showChartMessage(
            "import-activity",
            "No import activity available."
        );

        return;
    }

    const dates = [
        ...new Set(data.map(item => item.date))
    ].sort();

    const sources = [
        ...new Set(data.map(item => item.source))
    ];

    const sourceColors = {
        DShield: COLORS.accent,
        AbuseIPDB: COLORS.success,
        Spamhaus: COLORS.unknown
    };

    const lookup = new Map();

    data.forEach(item => {

        lookup.set(
            `${item.date}|${item.source}`,
            Number(item.count)
        );
    });

    const datasets = sources.map(source => ({
        label: source,

        data: dates.map(
            date => lookup.get(
                `${date}|${source}`
            ) || 0
        ),

        backgroundColor:
            sourceColors[source] || COLORS.secondary,

        borderRadius: 4,
        maxBarThickness: 35
    }));

    const options = baseChartOptions(true);

    options.scales = {
        x: categoryAxis(),
        y: numericAxis()
    };

    renderChart(
        "import-activity",
        {
            type: "bar",

            data: {
                labels: dates.map(formatShortDate),
                datasets
            },

            options
        }
    );
}


/* ========================================
   TOP REPORTED IP ADDRESSES
======================================== */

async function loadTopReportedIPs() {

    const data = await fetchData(
        `/analytics/top-reported?limit=${currentTopLimit}`
    );

    if (!data.length) {

        showChartMessage(
            "top-reported",
            "No report data available yet."
        );

        return;
    }

    $("top-reported-chart")
        .parentElement.style.height =
        `${Math.max(200, data.length * 32 + 65)}px`;

    const options = baseChartOptions();

    options.indexAxis = "y";

    options.scales = {

        x: numericAxis(),

        y: {
            grid: {
                display: false
            },

            ticks: {
                color: COLORS.secondary,
                autoSkip: false
            }
        }
    };

    options.interaction = {
        mode: "nearest",
        intersect: true
    };

    options.plugins.tooltip.callbacks = {

        afterLabel(context) {

            const item = data[context.dataIndex];

            return [
                `Risk: ${getRiskLabel(
                    item.risk,
                    item.checked_at
                )}`,
                `Source: ${item.source}`,
                `Checked: ${formatDate(
                    item.checked_at
                )}`
            ];
        }
    };

    options.onClick = (event, elements) => {

        if (!elements.length || isBusy()) {
            return;
        }

        const ip =
            data[elements[0].index].ip;

        showIPDetails(ip);
    };

    renderChart(
        "top-reported",
        {
            type: "bar",

            data: {
                labels: data.map(item => item.ip),

                datasets: [{
                    label: "Total Reports",

                    data: data.map(
                        item => Number(item.reports)
                    ),

                    backgroundColor: data.map(
                        item => getRiskColor(item.risk)
                    ),

                    borderRadius: 5,
                    maxBarThickness: 25
                }]
            },

            options
        }
    );
}


/* ========================================
   ANALYTICS MANAGEMENT
======================================== */

async function safeChartLoad(loader, name) {

    try {

        await loader();

    } catch (error) {

        showChartMessage(
            name,
            `Unable to load chart: ${error.message}`,
            true
        );
    }
}


async function loadAnalytics() {

    if (isLoadingAnalytics) {
        return;
    }

    isLoadingAnalytics = true;

    updateControls();

    try {

        await Promise.all([

            safeChartLoad(
                loadRiskDistribution,
                "risk-distribution"
            ),

            safeChartLoad(
                loadRiskHistogram,
                "risk-histogram"
            ),

            safeChartLoad(
                loadCheckActivity,
                "check-activity"
            ),

            safeChartLoad(
                loadImportActivity,
                "import-activity"
            ),

            safeChartLoad(
                loadTopReportedIPs,
                "top-reported"
            )
        ]);

    } finally {

        isLoadingAnalytics = false;

        updateControls();
    }
}


async function changeAnalyticsPeriod(days) {

    if (isBusy()) {
        return;
    }

    currentDays = days;

    document
        .querySelectorAll(".period-button")
        .forEach(button => {

            const active =
                Number(button.dataset.days) === days;

            button.classList.toggle(
                "active",
                active
            );

            button.setAttribute(
                "aria-pressed",
                String(active)
            );
        });

    isLoadingAnalytics = true;

    updateControls();

    try {

        await Promise.all([

            safeChartLoad(
                loadCheckActivity,
                "check-activity"
            ),

            safeChartLoad(
                loadImportActivity,
                "import-activity"
            )
        ]);

    } finally {

        isLoadingAnalytics = false;

        updateControls();
    }
}


async function changeTopLimit() {

    if (isBusy()) {
        return;
    }

    currentTopLimit = Number(
        $("top-reported-limit").value
    );

    isLoadingAnalytics = true;

    updateControls();

    try {

        await safeChartLoad(
            loadTopReportedIPs,
            "top-reported"
        );

    } finally {

        isLoadingAnalytics = false;

        updateControls();
    }
}


/* ========================================
   IP ADDRESS TABLE
======================================== */

function renderIPTable(data) {

    const body = $("ip-table-body");

    body.replaceChildren();

    if (!data.length) {

        showTableMessage(
            body,
            "No IP addresses found.",
            5
        );

        return;
    }

    data.forEach(item => {

        const row = document.createElement("tr");

        createCell(row, item.id);

        createCell(
            row,
            item.ip,
            "ip-address"
        );

        createRiskCell(
            row,
            item.risk,
            item.checked_at
        );

        createCell(
            row,
            formatDate(item.checked_at)
        );

        const action = document.createElement("td");

        const button = document.createElement("button");

        button.className = "table-action";

        button.textContent = "View";

        button.addEventListener(
            "click",
            () => showIPDetails(item.ip)
        );

        action.appendChild(button);

        row.appendChild(action);

        body.appendChild(row);
    });
}


async function loadIPs() {

    if (isLoadingIPs) {
        return;
    }

    isLoadingIPs = true;

    searchMode = false;

    hasNextPage = false;

    updateControls();

    const body = $("ip-table-body");

    showTableMessage(
        body,
        "Loading IP addresses...",
        5
    );

    try {

        let data;

        do {

            const params = new URLSearchParams({

                limit: String(PAGE_SIZE + 1),

                offset: String(
                    (currentPage - 1) * PAGE_SIZE
                )
            });

            if (currentRiskLevel) {

                params.set(
                    "risk_level",
                    currentRiskLevel
                );
            }

            data = await fetchData(
                `/ips?${params.toString()}`
            );

            if (data.length || currentPage <= 1) {
                break;
            }

            currentPage -= 1;

        } while (true);

        hasNextPage = data.length > PAGE_SIZE;

        renderIPTable(
            data.slice(0, PAGE_SIZE)
        );

    } catch (error) {

        showTableMessage(
            body,
            `Unable to load IP addresses: ${error.message}`,
            5,
            true
        );

    } finally {

        $("page-number").textContent =
            `Page ${currentPage}`;

        isLoadingIPs = false;

        updateControls();
    }
}


async function searchIP() {

    if (isBusy()) {
        return;
    }

    const ip = $("ip-search").value.trim();

    currentPage = 1;

    currentRiskLevel = "";

    $("risk-filter").value = "";

    if (!ip) {

        await loadIPs();

        return;
    }

    isLoadingIPs = true;

    searchMode = true;

    hasNextPage = false;

    updateControls();

    const body = $("ip-table-body");

    showTableMessage(
        body,
        "Searching...",
        5
    );

    try {

        const encodedIP = encodeURIComponent(ip);

        const item = await fetchData(
            `/ips/${encodedIP}`
        );

        const history = await fetchData(
            `/ips/${encodedIP}/history`
        );

        const latest = history[0];

        renderIPTable([{
            id: item.id,
            ip: item.ip,
            risk: latest?.risk ?? null,
            checked_at: latest?.checked_at ?? null
        }]);

    } catch (error) {

        let message = error.message;

        if (error.status === 404) {

            message =
                "IP address was not found in the database.";

        } else if (error.status === 422) {

            message =
                "Please enter a valid IPv4 or IPv6 address.";
        }

        showTableMessage(
            body,
            message,
            5,
            error.status !== 404
        );

    } finally {

        $("page-number").textContent =
            "Search results";

        isLoadingIPs = false;

        updateControls();
    }
}


/* ========================================
   IP HISTORY MODAL
======================================== */

function createHistorySummaryCard(label, value) {

    const card = document.createElement("div");

    card.className = "history-summary-card";

    const title = document.createElement("span");

    title.textContent = label;

    const number = document.createElement("strong");

    number.textContent = value;

    card.append(title, number);

    return card;
}


function createHistoryChartCard(title, id) {

    const card = document.createElement("article");

    card.className = "chart-card";

    const heading = document.createElement("div");

    heading.className = "card-heading";

    const label = document.createElement("h3");

    label.textContent = title;

    heading.appendChild(label);

    const container = document.createElement("div");

    container.className =
        "ip-history-chart-container";

    const canvas = document.createElement("canvas");

    canvas.id = id;

    container.appendChild(canvas);

    card.append(heading, container);

    return card;
}


function renderHistoryCharts(content, history) {

    if (typeof Chart === "undefined") {

        const message = document.createElement("p");

        message.className = "muted-text";

        message.textContent =
            "Chart.js is unavailable. History is shown below.";

        content.appendChild(message);

        return;
    }

    const chartGrid = document.createElement("div");

    chartGrid.className = "ip-history-charts";

    chartGrid.append(

        createHistoryChartCard(
            "Risk Score History",
            "ip-risk-history-chart"
        ),

        createHistoryChartCard(
            "Report Count History",
            "ip-reports-history-chart"
        )
    );

    content.appendChild(chartGrid);

    const chronological = [...history].reverse();

    const labels = chronological.map(
        item => formatDate(item.checked_at)
    );

    const riskOptions = baseChartOptions();

    riskOptions.scales = {
        x: categoryAxis(),
        y: numericAxis(100)
    };

    const reportOptions = baseChartOptions();

    reportOptions.scales = {
        x: categoryAxis(),
        y: numericAxis()
    };

    try {

        createChart(
            "ip-risk-history-chart",
            {
                type: "line",

                data: {
                    labels,

                    datasets: [{
                        label: "Risk Score",

                        data: chronological.map(
                            item => item.risk
                        ),

                        borderColor: COLORS.accent,

                        backgroundColor:
                            "rgba(56, 189, 248, 0.10)",

                        pointBackgroundColor:
                            chronological.map(
                                item => getRiskColor(
                                    item.risk
                                )
                            ),

                        fill: true,
                        tension: 0,
                        spanGaps: false,
                        pointRadius: 4
                    }]
                },

                options: riskOptions
            }
        );

        createChart(
            "ip-reports-history-chart",
            {
                type: "bar",

                data: {
                    labels,

                    datasets: [{
                        label: "Total Reports",

                        data: chronological.map(
                            item => item.reports
                        ),

                        backgroundColor:
                            COLORS.unknown,

                        borderRadius: 4,
                        maxBarThickness: 40
                    }]
                },

                options: reportOptions
            }
        );

    } catch {

        destroyChart("ip-risk-history-chart");

        destroyChart("ip-reports-history-chart");

        chartGrid.remove();

        const message = document.createElement("p");

        message.className = "muted-text";

        message.textContent =
            "History charts could not be rendered.";

        content.appendChild(message);
    }
}


function renderHistoryTable(content, history) {

    const heading = document.createElement("h3");

    heading.className = "history-table-title";

    heading.textContent = "Reputation History";

    const wrapper = document.createElement("div");

    wrapper.className = "table-wrapper";

    const table = document.createElement("table");

    const head = document.createElement("thead");

    const headerRow = document.createElement("tr");

    [
        "Source",
        "Risk Score",
        "Reports",
        "Checked At"
    ].forEach(label => {

        const th = document.createElement("th");

        th.textContent = label;

        headerRow.appendChild(th);
    });

    head.appendChild(headerRow);

    const body = document.createElement("tbody");

    history.forEach(item => {

        const row = document.createElement("tr");

        createCell(row, item.source);

        createRiskCell(
            row,
            item.risk,
            item.checked_at
        );

        createCell(
            row,
            formatNumber(item.reports)
        );

        createCell(
            row,
            formatDate(item.checked_at)
        );

        body.appendChild(row);
    });

    table.append(head, body);

    wrapper.appendChild(table);

    content.append(heading, wrapper);
}


async function showIPDetails(ip) {

    if (isBusy()) {
        return;
    }

    const modal = $("ip-history-modal");

    if (modal.open) {
        return;
    }

    const requestId = ++historyRequestId;

    const content = $("ip-history-content");

    destroyChart("ip-risk-history-chart");

    destroyChart("ip-reports-history-chart");

    $("ip-history-title").textContent = ip;

    content.textContent = "Loading IP history...";

    modal.showModal();

    try {

        const history = await fetchData(
            `/ips/${encodeURIComponent(ip)}/history`
        );

        if (
            !modal.open ||
            requestId !== historyRequestId
        ) {
            return;
        }

        content.replaceChildren();

        if (!history.length) {

            content.textContent =
                "No reputation checks have been recorded for this IP.";

            return;
        }

        const latest = history[0];

        const summary = document.createElement("div");

        summary.className = "history-summary";

        summary.append(

            createHistorySummaryCard(
                "Latest Risk Score",
                getRiskLabel(
                    latest.risk,
                    latest.checked_at
                )
            ),

            createHistorySummaryCard(
                "Latest Report Count",
                formatNumber(latest.reports)
            ),

            createHistorySummaryCard(
                "Recorded Checks",
                formatNumber(history.length)
            )
        );

        content.appendChild(summary);

        renderHistoryCharts(content, history);

        renderHistoryTable(content, history);

    } catch (error) {

        if (
            modal.open &&
            requestId === historyRequestId
        ) {

            content.textContent =
                `Unable to load history: ${error.message}`;
        }
    }
}


function initializeHistoryEvents() {

    $("close-history-modal").addEventListener(
        "click",
        () => $("ip-history-modal").close()
    );

    $("ip-history-modal").addEventListener(
        "close",
        () => {

            historyRequestId += 1;

            destroyChart("ip-risk-history-chart");

            destroyChart("ip-reports-history-chart");

            $("ip-history-content").replaceChildren();
        }
    );
}


/* ========================================
   IMPORT HISTORY
======================================== */

async function loadImports() {

    const body = $("imports-table-body");

    try {

        const data = await fetchData("/imports");

        body.replaceChildren();

        if (!data.length) {

            showTableMessage(
                body,
                "No import operations recorded yet.",
                6
            );

            return;
        }

        data.forEach(item => {

            const row = document.createElement("tr");

            createCell(row, item.id);

            createCell(row, item.source);

            const statusCell =
                document.createElement("td");

            const status =
                document.createElement("span");

            const statusClass = [
                "success",
                "failed",
                "running"
            ].includes(item.status)
                ? item.status
                : "neutral";

            status.className =
                `status-badge status-${statusClass}`;

            status.textContent = item.status;

            statusCell.appendChild(status);

            row.appendChild(statusCell);

            createCell(
                row,
                formatNumber(item.records_imported)
            );

            createCell(
                row,
                formatDate(item.started_at)
            );

            createCell(
                row,
                formatDate(item.finished_at)
            );

            body.appendChild(row);
        });

    } catch (error) {

        showTableMessage(
            body,
            `Unable to load import history: ${error.message}`,
            6,
            true
        );
    }
}


/* ========================================
   DASHBOARD REFRESH
======================================== */

async function refreshDashboard(resetFilters = false) {

    if (isRefreshing) {
        return;
    }

    isRefreshing = true;

    currentPage = 1;

    searchMode = false;

    hasNextPage = false;

    $("ip-search").value = "";

    if (resetFilters) {

        currentRiskLevel = "";

        $("risk-filter").value = "";
    }

    updateControls();

    try {

        await Promise.all([

            checkSystemStatus(),

            loadSettingsStatus(),

            loadStats(),

            loadIPs(),

            loadImports(),

            loadAnalytics()
        ]);

    } finally {

        isRefreshing = false;

        updateControls();
    }
}


/* ========================================
   DSHIELD / ABUSEIPDB OPERATIONS
======================================== */

async function runImport(
    endpoint,
    buttonId,
    originalText,
    loadingText
) {

    if (isBusy()) {
        return;
    }

    isImporting = true;

    const button = $(buttonId);

    setButtonLoading(
        button,
        true,
        loadingText
    );

    updateControls();

    try {

        const result = await fetchData(
            endpoint,
            {
                method: "POST"
            }
        );

        if (result.status === "success") {

            showNotification(
                `${result.source}: ${
                    result.records_imported
                } records saved.`,
                "success"
            );

        } else if (result.status === "skipped") {

            showNotification(
                "No IP addresses available for processing.",
                "info"
            );

        } else if (
            result.status === "not_configured"
        ) {

            showNotification(
                "Configure your AbuseIPDB API key first.",
                "warning"
            );

        } else {

            showNotification(
                `${result.source}: operation failed.`,
                "error"
            );
        }

    } catch (error) {

        if (error.status === 409) {

            showNotification(
                "Another database operation is already running.",
                "warning"
            );

        } else {

            showNotification(
                error.message,
                "error"
            );
        }

    } finally {

        try {

            await refreshDashboard();

        } finally {

            isImporting = false;

            setButtonLoading(
                button,
                false,
                originalText
            );

            updateControls();
        }
    }
}


async function collectIPs() {

    if (isBusy() || !apiOnline) {
        return;
    }

    await runImport(
        "/imports/dshield",
        "collect-button",
        "Collect IPs",
        "Collecting..."
    );
}


async function runEnrichment() {

    if (isBusy() || !apiOnline) {
        return;
    }

    if (
        !configurationAvailable ||
        !apiKeyConfigured
    ) {

        showNotification(
            "Configure your AbuseIPDB API key first.",
            "warning"
        );

        await openSettingsModal();

        return;
    }

    const input = window.prompt(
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
            "Enter an integer between 1 and 50.",
            "error"
        );

        return;
    }

    await runImport(
        `/enrichment/abuseipdb?limit=${limit}`,
        "enrichment-button",
        "Run Enrichment",
        "Checking IPs..."
    );
}


/* ========================================
   DATABASE RESET
======================================== */

function updateResetModalState() {

    const input = $("reset-confirmation-input");

    setDisabled(
        "confirm-reset-button",
        isBusy() ||
        !apiOnline ||
        input.value !== "RESET"
    );

    setDisabled(
        "reset-confirmation-input",
        isResetting
    );

    setDisabled(
        "cancel-reset-button",
        isResetting
    );

    setDisabled(
        "close-reset-modal",
        isResetting
    );
}


function openResetModal() {

    if (isBusy() || !apiOnline) {
        return;
    }

    const modal = $("reset-database-modal");

    if (modal.open) {
        return;
    }

    $("reset-confirmation-input").value = "";

    updateResetModalState();

    modal.showModal();
}


function closeResetModal() {

    if (isResetting) {
        return;
    }

    const modal = $("reset-database-modal");

    if (modal.open) {
        modal.close();
    }
}


async function resetDatabase() {

    if (
        isBusy() ||
        !apiOnline ||
        !$("reset-database-modal").open ||
        $("reset-confirmation-input").value !== "RESET"
    ) {
        return;
    }

    isResetting = true;

    let resetSucceeded = false;

    let failureMessage = "";

    setButtonLoading(
        $("confirm-reset-button"),
        true,
        "Resetting..."
    );

    updateControls();

    try {

        const result = await fetchData(
            "/database/reset?confirm=RESET",
            {
                method: "DELETE"
            }
        );

        resetSucceeded = result.status === "success";

        if (!resetSucceeded) {

            failureMessage =
                "Database reset could not be confirmed.";
        }

    } catch (error) {

        failureMessage = error.status === 409
            ? "Another database operation is already running."
            : `Reset could not be confirmed: ${error.message}`;

    } finally {

        $("reset-database-modal").close();

        try {

            await refreshDashboard(
                resetSucceeded
            );

        } finally {

            isResetting = false;

            $("reset-confirmation-input").value = "";

            setButtonLoading(
                $("confirm-reset-button"),
                false,
                "Reset Database"
            );

            updateControls();
        }
    }

    if (resetSucceeded) {

        showNotification(
            "Database successfully reset.",
            "success"
        );

    } else {

        showNotification(
            failureMessage,
            "error"
        );
    }
}


function initializeResetEvents() {

    $("reset-database-button").addEventListener(
        "click",
        openResetModal
    );

    $("close-reset-modal").addEventListener(
        "click",
        closeResetModal
    );

    $("cancel-reset-button").addEventListener(
        "click",
        closeResetModal
    );

    $("confirm-reset-button").addEventListener(
        "click",
        resetDatabase
    );

    $("reset-confirmation-input").addEventListener(
        "input",
        updateResetModalState
    );

    $("reset-database-modal").addEventListener(
        "cancel",
        event => {

            event.preventDefault();

            closeResetModal();
        }
    );

    $("reset-database-modal").addEventListener(
        "close",
        () => {

            $("reset-confirmation-input").value = "";

            updateResetModalState();
        }
    );
}


/* ========================================
   NAVIGATION
======================================== */

function initializeNavigation() {

    function updateActiveLink() {

        const hash =
            window.location.hash || "#dashboard";

        document
            .querySelectorAll(".nav-link")
            .forEach(link => {

                link.classList.toggle(
                    "active",
                    link.getAttribute("href") === hash
                );
            });
    }

    window.addEventListener(
        "hashchange",
        updateActiveLink
    );

    updateActiveLink();
}


/* ========================================
   EVENT LISTENERS
======================================== */

function initializeAnalyticsEvents() {

    document
        .querySelectorAll(".period-button")
        .forEach(button => {

            button.addEventListener(
                "click",
                () => changeAnalyticsPeriod(
                    Number(button.dataset.days)
                )
            );
        });

    $("top-reported-limit").addEventListener(
        "change",
        changeTopLimit
    );

    $("refresh-analytics-button").addEventListener(
        "click",
        async () => {

            if (isBusy()) {
                return;
            }

            isRefreshing = true;

            updateControls();

            try {

                await Promise.all([

                    checkSystemStatus(),

                    loadSettingsStatus(),

                    loadStats(),

                    loadAnalytics()
                ]);

            } finally {

                isRefreshing = false;

                updateControls();
            }
        }
    );
}


function initializeIPEvents() {

    $("search-button").addEventListener(
        "click",
        searchIP
    );

    $("ip-search").addEventListener(
        "keydown",
        event => {

            if (event.key === "Enter") {

                event.preventDefault();

                searchIP();
            }
        }
    );

    $("risk-filter").addEventListener(
        "change",
        () => {

            if (isBusy()) {
                return;
            }

            currentRiskLevel =
                $("risk-filter").value;

            currentPage = 1;

            searchMode = false;

            $("ip-search").value = "";

            loadIPs();
        }
    );

    $("previous-page").addEventListener(
        "click",
        () => {

            if (
                isBusy() ||
                searchMode ||
                currentPage <= 1
            ) {
                return;
            }

            currentPage -= 1;

            loadIPs();
        }
    );

    $("next-page").addEventListener(
        "click",
        () => {

            if (
                isBusy() ||
                searchMode ||
                !hasNextPage
            ) {
                return;
            }

            currentPage += 1;

            loadIPs();
        }
    );

    $("collect-button").addEventListener(
        "click",
        collectIPs
    );

    $("enrichment-button").addEventListener(
        "click",
        runEnrichment
    );
}


/* ========================================
   PERIODIC STATUS CHECKS
======================================== */

async function refreshConnectionStatus() {

    if (
        isSavingSettings ||
        isLoadingSettings
    ) {
        return;
    }

    const online = await checkSystemStatus();

    if (online) {

        await loadSettingsStatus();
    }
}


/* ========================================
   APPLICATION INITIALIZATION
======================================== */

async function initializeApp() {

    currentPage = 1;

    currentRiskLevel = "";

    currentDays = 7;

    currentTopLimit = Number(
        $("top-reported-limit").value
    );

    configureChartJS();

    initializeNavigation();

    initializeSettingsEvents();

    initializeHistoryEvents();

    initializeAnalyticsEvents();

    initializeIPEvents();

    initializeResetEvents();

    updateIntegrationUI();

    updateControls();

    await refreshDashboard();

    setInterval(
        refreshConnectionStatus,
        30000
    );

    document.addEventListener(
        "visibilitychange",
        () => {

            if (
                document.visibilityState === "visible"
            ) {

                refreshConnectionStatus();
            }
        }
    );
}


document.addEventListener(
    "DOMContentLoaded",
    initializeApp
);
