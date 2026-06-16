import crypto from "node:crypto";
import { config } from "./config.js";
let tokenCache = null;
function correlationId() {
    return crypto.randomUUID();
}
function authHeader() {
    return `Basic ${Buffer.from(`${config.walmartClientId}:${config.walmartClientSecret}`).toString("base64")}`;
}
function walmartHeaders(accessToken) {
    const headers = {
        Accept: "application/json",
        "Content-Type": "application/json",
        "WM_QOS.CORRELATION_ID": correlationId(),
        "WM_SVC.NAME": "Walmart Marketplace"
    };
    if (config.walmartChannelType) {
        headers["WM_CONSUMER.CHANNEL.TYPE"] = config.walmartChannelType;
    }
    if (accessToken) {
        headers["WM_SEC.ACCESS_TOKEN"] = accessToken;
    }
    return headers;
}
async function getAccessToken() {
    if (tokenCache && tokenCache.expiresAt > Date.now() + 60_000) {
        return tokenCache.value;
    }
    if (!config.walmartClientId || !config.walmartClientSecret) {
        throw new Error("Walmart API credentials are missing.");
    }
    const body = new URLSearchParams({ grant_type: "client_credentials" });
    const response = await fetch(`${config.walmartApiBaseUrl}/v3/token`, {
        method: "POST",
        headers: {
            ...walmartHeaders(),
            Authorization: authHeader(),
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body
    });
    if (!response.ok) {
        const text = await response.text();
        throw new Error(`Walmart token request failed: ${response.status} ${text}`);
    }
    const data = (await response.json());
    if (!data.access_token) {
        throw new Error("Walmart token response did not include access_token.");
    }
    tokenCache = {
        value: data.access_token,
        expiresAt: Date.now() + Number(data.expires_in ?? 900) * 1000
    };
    return tokenCache.value;
}
function extractAvailableQty(data) {
    if (!data || typeof data !== "object") {
        return 0;
    }
    const record = data;
    const quantity = record.quantity;
    const directAmount = record.availableQty ?? record.availableQuantity ?? record.inventory;
    const nestedAmount = quantity?.amount;
    const value = Number(directAmount ?? nestedAmount ?? 0);
    return Number.isFinite(value) ? value : 0;
}
function mockQtyForSku(sku) {
    const score = Array.from(sku).reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return 18 + (score % 240);
}
export async function fetchWalmartInventory(sku) {
    const cleanSku = sku.trim();
    if (!cleanSku) {
        throw new Error("SKU is required.");
    }
    if (config.walmartMockMode) {
        return {
            sku: cleanSku,
            availableQty: mockQtyForSku(cleanSku),
            raw: { mode: "mock" }
        };
    }
    const accessToken = await getAccessToken();
    const url = new URL(`${config.walmartApiBaseUrl}/v3/inventory`);
    url.searchParams.set("sku", cleanSku);
    const response = await fetch(url, {
        headers: walmartHeaders(accessToken)
    });
    if (!response.ok) {
        const text = await response.text();
        throw new Error(`Walmart inventory request failed for ${cleanSku}: ${response.status} ${text}`);
    }
    const raw = await response.json();
    return {
        sku: cleanSku,
        availableQty: extractAvailableQty(raw),
        raw
    };
}
