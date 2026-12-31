"use client";

import { useEffect, useState } from "react";
import { Banner, PageHeader } from "@/components/ui";

type CostRow = {
  sku: string;
  productName?: string;
  costPrice: number;
  packagingCost: number;
};

type Settings = {
  defaultPackagingCost: number;
  returnStockLossPct: number;
  rtoStockLossPct: number;
};

export default function CostsPage() {
  const [costs, setCosts] = useState<CostRow[]>([]);
  const [settings, setSettings] = useState<Settings>({
    defaultPackagingCost: 0,
    returnStockLossPct: 0,
    rtoStockLossPct: 0,
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const [costRes, settingRes] = await Promise.all([fetch("/api/costs"), fetch("/api/settings")]);
    const costJson = await costRes.json();
    const settingJson = await settingRes.json();
    if (!costRes.ok) throw new Error(costJson.error || "Could not load costs");
    setCosts(costJson.costs || []);
    if (settingRes.ok) setSettings(settingJson.settings);
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, []);

  function update(sku: string, field: "costPrice" | "packagingCost", value: string) {
    setCosts((rows) => rows.map((row) => (row.sku === sku ? { ...row, [field]: Number(value) } : row)));
  }

  async function saveCosts() {
    setError("");
    const res = await fetch("/api/costs", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ costs }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Could not save costs");
      return;
    }
    setCosts(json.costs || []);
    setMessage("SKU costs saved. Dashboard profit will use these values.");
  }

  async function saveSettings() {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Could not save settings");
      return;
    }
    setSettings(json.settings);
    setMessage("Return and packaging rules saved.");
  }

  return (
    <div>
      <PageHeader
        eyebrow="Your costs"
        title="Enter what each SKU costs you"
        subtitle="Meesho never exports purchase cost. Add making + buying cost once. Packaging can be set per SKU or as a default for every dispatched order."
      />
      {error ? <Banner tone="error">{error}</Banner> : null}
      {message ? <Banner tone="ok">{message}</Banner> : null}

      <section className="card mb-5 grid gap-3 p-5 md:grid-cols-4">
        <label className="text-sm">
          Default packaging ₹
          <input
            type="number"
            className="mt-1 w-full rounded-xl border border-line px-3 py-2"
            value={settings.defaultPackagingCost}
            onChange={(event) => setSettings({ ...settings, defaultPackagingCost: Number(event.target.value) })}
          />
        </label>
        <label className="text-sm">
          Return stock loss %
          <input
            type="number"
            className="mt-1 w-full rounded-xl border border-line px-3 py-2"
            value={settings.returnStockLossPct}
            onChange={(event) => setSettings({ ...settings, returnStockLossPct: Number(event.target.value) })}
          />
        </label>
        <label className="text-sm">
          RTO stock loss %
          <input
            type="number"
            className="mt-1 w-full rounded-xl border border-line px-3 py-2"
            value={settings.rtoStockLossPct}
            onChange={(event) => setSettings({ ...settings, rtoStockLossPct: Number(event.target.value) })}
          />
        </label>
        <div className="flex items-end">
          <button type="button" onClick={saveSettings} className="rounded-full bg-ink px-4 py-2 text-sm text-white">
            Save rules
          </button>
        </div>
        <p className="md:col-span-4 text-xs text-ink-soft">
          Default is 0% stock loss: returned and RTO goods are treated as coming back. Raise the percent if some returned stock cannot be sold again.
        </p>
      </section>

      <section className="card table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Product</th>
              <th>Cost price ₹</th>
              <th>Packaging ₹</th>
            </tr>
          </thead>
          <tbody>
            {costs.map((row) => (
              <tr key={row.sku}>
                <td className="font-medium">{row.sku}</td>
                <td className="max-w-md text-ink-soft">{row.productName}</td>
                <td>
                  <input
                    type="number"
                    className="w-28 rounded-xl border border-line px-3 py-2"
                    value={row.costPrice}
                    onChange={(event) => update(row.sku, "costPrice", event.target.value)}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    className="w-28 rounded-xl border border-line px-3 py-2"
                    value={row.packagingCost}
                    onChange={(event) => update(row.sku, "packagingCost", event.target.value)}
                  />
                </td>
              </tr>
            ))}
            {!costs.length ? (
              <tr>
                <td colSpan={4} className="text-ink-soft">
                  Upload orders or payments first. SKUs will appear here automatically.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
      <button type="button" onClick={saveCosts} className="mt-4 rounded-full bg-rose px-5 py-2.5 text-sm text-white">
        Save SKU costs
      </button>
    </div>
  );
}
