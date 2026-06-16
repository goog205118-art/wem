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

const roundOne = (value: number) => Math.round(value * 10) / 10;
const roundInt = (value: number) => Math.max(0, Math.ceil(value));

export function calculateInventoryMetrics(input: InventoryInput): InventoryMetrics {
  const averageDailySales = Math.max(0, input.averageDailySales);
  const availableQty = Math.max(0, input.availableQty);
  const inboundQty = Math.max(0, input.inboundQty);
  const leadTimeDays = Math.max(0, input.leadTimeDays);
  const safetyStockDays = Math.max(0, input.safetyStockDays);
  const targetCoverDays = Math.max(0, input.targetCoverDays);

  const sellableDays = averageDailySales > 0 ? roundOne(availableQty / averageDailySales) : null;
  const projectedCoverDays =
    averageDailySales > 0 ? roundOne((availableQty + inboundQty) / averageDailySales) : null;
  const reorderPoint = roundInt(averageDailySales * (leadTimeDays + safetyStockDays));
  const targetStock = roundInt(averageDailySales * targetCoverDays);
  const suggestedReorderQty = roundInt(targetStock - availableQty - inboundQty);

  let status: InventoryStatus = "healthy";
  if (availableQty <= 0) {
    status = "stockout";
  } else if (availableQty <= reorderPoint) {
    status = "reorder";
  } else if (sellableDays !== null && sellableDays <= leadTimeDays + safetyStockDays + 7) {
    status = "watch";
  }

  return {
    ...input,
    availableQty,
    averageDailySales,
    inboundQty,
    leadTimeDays,
    safetyStockDays,
    targetCoverDays,
    sellableDays,
    projectedCoverDays,
    reorderPoint,
    targetStock,
    suggestedReorderQty,
    status
  };
}

export function calculateBatch(inputs: InventoryInput[]): InventoryMetrics[] {
  return inputs.map(calculateInventoryMetrics);
}
