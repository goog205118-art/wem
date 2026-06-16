import express from "express";
import cors from "cors";
import { z } from "zod";
import { calculateBatch } from "@walmart-workbench/inventory-core";
import { config } from "./config.js";
import { fetchWalmartInventory } from "./walmart.js";
const app = express();
app.use(cors({
    origin: config.corsOrigin === "*" ? true : config.corsOrigin
}));
app.use(express.json({ limit: "1mb" }));
const inventoryInputSchema = z.object({
    sku: z.string().min(1),
    name: z.string().optional(),
    averageDailySales: z.coerce.number().min(0),
    inboundQty: z.coerce.number().min(0).default(0),
    leadTimeDays: z.coerce.number().min(0).default(21),
    safetyStockDays: z.coerce.number().min(0).default(14),
    targetCoverDays: z.coerce.number().min(0).default(60)
});
const syncSchema = z.object({
    items: z.array(inventoryInputSchema).min(1).max(100)
});
app.get("/health", (_request, response) => {
    response.json({
        ok: true,
        service: "walmart-workbench-api",
        mockMode: config.walmartMockMode
    });
});
app.post("/api/inventory/sync", async (request, response, next) => {
    try {
        const payload = syncSchema.parse(request.body);
        const inventory = await Promise.all(payload.items.map(async (item) => {
            const walmart = await fetchWalmartInventory(item.sku);
            return {
                ...item,
                availableQty: walmart.availableQty
            };
        }));
        response.json({
            updatedAt: new Date().toISOString(),
            items: calculateBatch(inventory)
        });
    }
    catch (error) {
        next(error);
    }
});
app.use((error, _request, response, _next) => {
    const status = error instanceof z.ZodError ? 400 : 500;
    response.status(status).json({
        ok: false,
        message: error instanceof Error ? error.message : "Unexpected server error"
    });
});
app.listen(config.port, () => {
    console.log(`Walmart workbench API is listening on http://localhost:${config.port}`);
});
