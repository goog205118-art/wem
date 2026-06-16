import "dotenv/config";
export const config = {
    port: Number(process.env.PORT ?? 8787),
    corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:3000",
    walmartApiBaseUrl: process.env.WALMART_API_BASE_URL ?? "https://marketplace.walmartapis.com",
    walmartClientId: process.env.WALMART_CLIENT_ID ?? "",
    walmartClientSecret: process.env.WALMART_CLIENT_SECRET ?? "",
    walmartChannelType: process.env.WALMART_CHANNEL_TYPE ?? "",
    walmartMarket: process.env.WALMART_MARKET ?? "us",
    walmartMockMode: (process.env.WALMART_MOCK_MODE ?? "true").toLowerCase() === "true"
};
