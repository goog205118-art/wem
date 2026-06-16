"use client";

import { FormEvent, useMemo, useState } from "react";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Plus,
  RefreshCcw,
  Trash2,
  TrendingUp
} from "lucide-react";
import { calculateBatch, type InventoryMetrics } from "@walmart-workbench/inventory-core";

type WorkbenchRow = {
  id: string;
  sku: string;
  name: string;
  availableQty: number;
  averageDailySales: number;
  inboundQty: number;
  leadTimeDays: number;
  safetyStockDays: number;
  targetCoverDays: number;
};

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8787";

const initialRows: WorkbenchRow[] = [
  {
    id: "1",
    sku: "WM-DEMO-001",
    name: "Hero SKU",
    availableQty: 128,
    averageDailySales: 6,
    inboundQty: 60,
    leadTimeDays: 21,
    safetyStockDays: 14,
    targetCoverDays: 60
  },
  {
    id: "2",
    sku: "WM-DEMO-002",
    name: "Low Cover SKU",
    availableQty: 42,
    averageDailySales: 5,
    inboundQty: 0,
    leadTimeDays: 25,
    safetyStockDays: 10,
    targetCoverDays: 55
  },
  {
    id: "3",
    sku: "WM-DEMO-003",
    name: "New Arrival",
    availableQty: 220,
    averageDailySales: 3,
    inboundQty: 80,
    leadTimeDays: 18,
    safetyStockDays: 12,
    targetCoverDays: 70
  }
];

const statusLabel = {
  healthy: "健康",
  watch: "观察",
  reorder: "补货",
  stockout: "断货"
};

function numberValue(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function statusClass(status: InventoryMetrics["status"]) {
  return `status status-${status}`;
}

export default function Home() {
  const [rows, setRows] = useState(initialRows);
  const [isSyncing, setIsSyncing] = useState(false);
  const [message, setMessage] = useState("当前使用本地数据计算，可点击同步拉取后端库存。");

  const metrics = useMemo(
    () =>
      calculateBatch(
        rows.map(({ id: _id, ...row }) => ({
          ...row,
          name: row.name || row.sku
        }))
      ),
    [rows]
  );

  const summary = useMemo(() => {
    const totalAvailable = metrics.reduce((sum, item) => sum + item.availableQty, 0);
    const needReorder = metrics.filter((item) => item.status === "reorder" || item.status === "stockout").length;
    const suggestedUnits = metrics.reduce((sum, item) => sum + item.suggestedReorderQty, 0);
    const averageCover =
      metrics.length > 0
        ? metrics.reduce((sum, item) => sum + (item.projectedCoverDays ?? 0), 0) / metrics.length
        : 0;

    return {
      totalAvailable,
      needReorder,
      suggestedUnits,
      averageCover: Math.round(averageCover * 10) / 10
    };
  }, [metrics]);

  function updateRow(id: string, field: keyof WorkbenchRow, value: string) {
    setRows((current) =>
      current.map((row) =>
        row.id === id
          ? {
              ...row,
              [field]: field === "sku" || field === "name" ? value : numberValue(value)
            }
          : row
      )
    );
  }

  function addRow() {
    setRows((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        sku: "",
        name: "",
        availableQty: 0,
        averageDailySales: 1,
        inboundQty: 0,
        leadTimeDays: 21,
        safetyStockDays: 14,
        targetCoverDays: 60
      }
    ]);
  }

  function removeRow(id: string) {
    setRows((current) => current.filter((row) => row.id !== id));
  }

  async function syncInventory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSyncing(true);
    setMessage("正在连接后端代理并同步库存...");

    try {
      const response = await fetch(`${apiBaseUrl}/api/inventory/sync`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          items: rows
            .filter((row) => row.sku.trim())
            .map(({ id: _id, availableQty: _availableQty, ...row }) => row)
        })
      });

      if (!response.ok) {
        const error = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(error?.message ?? "同步失败，请检查后端代理。");
      }

      const data = (await response.json()) as { updatedAt: string; items: InventoryMetrics[] };
      setRows((current) =>
        current.map((row) => {
          const synced = data.items.find((item) => item.sku === row.sku);
          return synced ? { ...row, availableQty: synced.availableQty } : row;
        })
      );
      setMessage(`库存已同步，更新时间 ${new Date(data.updatedAt).toLocaleString("zh-CN")}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "同步失败，请稍后重试。");
    } finally {
      setIsSyncing(false);
    }
  }

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Boxes size={22} />
          </div>
          <div>
            <strong>Walmart Workbench</strong>
            <span>运营任务台</span>
          </div>
        </div>

        <nav className="nav-list" aria-label="工作任务">
          <button className="nav-item active" type="button">
            <ClipboardList size={18} />
            库存管理
          </button>
          <button className="nav-item" type="button" disabled>
            <TrendingUp size={18} />
            销售趋势
          </button>
          <button className="nav-item" type="button" disabled>
            <AlertTriangle size={18} />
            异常预警
          </button>
        </nav>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">实时库存 · 补货建议 · 可售天数</p>
            <h1>SKU 库存工作台</h1>
          </div>
          <form onSubmit={syncInventory}>
            <button className="primary-button" type="submit" disabled={isSyncing}>
              {isSyncing ? <Loader2 className="spin" size={18} /> : <RefreshCcw size={18} />}
              同步库存
            </button>
          </form>
        </header>

        <div className="summary-grid">
          <section className="metric-card">
            <span>可售库存</span>
            <strong>{summary.totalAvailable}</strong>
          </section>
          <section className="metric-card">
            <span>需补货 SKU</span>
            <strong>{summary.needReorder}</strong>
          </section>
          <section className="metric-card">
            <span>建议补货量</span>
            <strong>{summary.suggestedUnits}</strong>
          </section>
          <section className="metric-card">
            <span>平均覆盖天数</span>
            <strong>{summary.averageCover}</strong>
          </section>
        </div>

        <p className="notice">
          <CheckCircle2 size={16} />
          {message}
        </p>

        <section className="table-panel">
          <div className="panel-heading">
            <div>
              <h2>库存公式</h2>
              <p>可售天数 = 当前可售库存 / 日均销量；建议补货量 = 目标库存 - 当前库存 - 在途库存。</p>
            </div>
            <button className="ghost-button" type="button" onClick={addRow} title="新增 SKU">
              <Plus size={18} />
              新增 SKU
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>名称</th>
                  <th>库存</th>
                  <th>日均销量</th>
                  <th>在途</th>
                  <th>补货周期</th>
                  <th>安全天数</th>
                  <th>目标天数</th>
                  <th>可售天数</th>
                  <th>建议补货</th>
                  <th>状态</th>
                  <th aria-label="操作" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const item = metrics[index];
                  return (
                    <tr key={row.id}>
                      <td>
                        <input value={row.sku} onChange={(event) => updateRow(row.id, "sku", event.target.value)} />
                      </td>
                      <td>
                        <input value={row.name} onChange={(event) => updateRow(row.id, "name", event.target.value)} />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          value={row.availableQty}
                          onChange={(event) => updateRow(row.id, "availableQty", event.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          value={row.averageDailySales}
                          onChange={(event) => updateRow(row.id, "averageDailySales", event.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          value={row.inboundQty}
                          onChange={(event) => updateRow(row.id, "inboundQty", event.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          value={row.leadTimeDays}
                          onChange={(event) => updateRow(row.id, "leadTimeDays", event.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          value={row.safetyStockDays}
                          onChange={(event) => updateRow(row.id, "safetyStockDays", event.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          value={row.targetCoverDays}
                          onChange={(event) => updateRow(row.id, "targetCoverDays", event.target.value)}
                        />
                      </td>
                      <td className="numeric">{item.sellableDays ?? "-"}</td>
                      <td className="numeric emphasis">{item.suggestedReorderQty}</td>
                      <td>
                        <span className={statusClass(item.status)}>{statusLabel[item.status]}</span>
                      </td>
                      <td>
                        <button className="icon-button" type="button" onClick={() => removeRow(row.id)} title="删除">
                          <Trash2 size={17} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </section>
    </main>
  );
}
