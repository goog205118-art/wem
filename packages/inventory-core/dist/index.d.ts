export type InventoryStatus = "healthy" | "watch" | "reorder" | "stockout";
export type InventoryInput = {
    sku: string;
    name?: string;
    availableQty: number;
    averageDailySales: number;
    inboundQty: number;
    leadTimeDays: number;
    safetyStockDays: number;
    targetCoverDays: number;
};
export type InventoryMetrics = InventoryInput & {
    sellableDays: number | null;
    projectedCoverDays: number | null;
    reorderPoint: number;
    targetStock: number;
    suggestedReorderQty: number;
    status: InventoryStatus;
};
export declare function calculateInventoryMetrics(input: InventoryInput): InventoryMetrics;
export declare function calculateBatch(inputs: InventoryInput[]): InventoryMetrics[];
