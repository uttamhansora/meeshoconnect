"use client";

import { useEffect, useState } from "react";
import { DataTable } from "@/components/DataTable";
import { Banner, PageHeader } from "@/components/ui";

type UploadRow = {
  _id: string;
  type: string;
  filename: string;
  rowCount: number;
  months: string[];
  notes?: string;
  createdAt: string;
};

export default function UploadPage() {
  const [orderFiles, setOrderFiles] = useState<FileList | null>(null);
  const [paymentFiles, setPaymentFiles] = useState<FileList | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState<UploadRow[]>([]);

  async function loadUploads() {
    const res = await fetch("/api/uploads");
    const json = await res.json();
    if (res.ok) setUploads(json.uploads || []);
  }

  useEffect(() => {
    fetch("/api/uploads")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (ok) setUploads(json.uploads || []);
      })
      .catch(() => undefined);
  }, []);

  async function send(kind: "orders" | "payments", files: FileList | null) {
    if (!files?.length) {
      setError(kind === "orders" ? "Choose one or more order CSV files." : "Choose one or more payment Excel files.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    const form = new FormData();
    Array.from(files).forEach((file) => form.append("files", file));
    try {
      const res = await fetch(`/api/upload/${kind}`, { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed");
      const summary = (json.results || [])
        .map((item: { filename: string; orders?: number; payments?: number }) =>
          kind === "orders" ? `${item.filename}: ${item.orders} orders` : `${item.filename}: ${item.payments} payments`,
        )
        .join(" · ");
      setMessage(summary || "Upload complete");
      await loadUploads();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this upload and the rows that still belong to it?")) return;
    await fetch(`/api/uploads?id=${id}`, { method: "DELETE" });
    await loadUploads();
  }

  return (
    <div>
      <PageHeader
        eyebrow="Import"
        title="Upload orders and payments"
        subtitle="Drop multiple monthly files. Order CSV comes from Meesho Orders. Payment Excel is Payments to Date, with Order Payments and Ads Cost sheets."
      />
      {error ? <Banner tone="error">{error}</Banner> : null}
      {message ? <Banner tone="ok">{message}</Banner> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-display text-2xl">Order CSV</h2>
          <p className="mt-2 text-sm text-ink-soft">Columns used: Sub Order No, status, SKU, product, quantity, price, state.</p>
          <input
            type="file"
            accept=".csv,text/csv"
            multiple
            className="mt-4 block w-full text-sm"
            onChange={(event) => setOrderFiles(event.target.files)}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => send("orders", orderFiles)}
            className="mt-4 rounded-full bg-ink px-5 py-2.5 text-sm text-white disabled:opacity-50"
          >
            {busy ? "Uploading…" : "Upload order files"}
          </button>
        </section>
        <section className="card p-5">
          <h2 className="font-display text-2xl">Payment Excel</h2>
          <p className="mt-2 text-sm text-ink-soft">Reads Order Payments, Ads Cost, Referral, and Compensation sheets.</p>
          <input
            type="file"
            accept=".xlsx,.xls"
            multiple
            className="mt-4 block w-full text-sm"
            onChange={(event) => setPaymentFiles(event.target.files)}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => send("payments", paymentFiles)}
            className="mt-4 rounded-full bg-rose px-5 py-2.5 text-sm text-white disabled:opacity-50"
          >
            {busy ? "Uploading…" : "Upload payment files"}
          </button>
        </section>
      </div>

      <div className="mt-5">
        <h2 className="mb-3 font-display text-2xl">Upload history</h2>
        <DataTable
          rows={uploads}
          rowKey={(row) => row._id}
          searchPlaceholder="Search file name or month"
          searchText={(row) => `${row.filename} ${row.type} ${(row.months || []).join(" ")} ${row.notes || ""}`}
          empty="No files uploaded yet."
          columns={[
            {
              key: "filename",
              header: "File",
              sortable: true,
              sortValue: (row) => row.filename,
              render: (row) => (
                <>
                  <div className="font-medium">{row.filename}</div>
                  <div className="text-xs text-ink-soft">{row.notes}</div>
                </>
              ),
            },
            { key: "type", header: "Type", sortable: true, sortValue: (row) => row.type, render: (row) => <span className="capitalize">{row.type}</span> },
            { key: "rowCount", header: "Rows", align: "right", sortable: true, sortValue: (row) => row.rowCount, render: (row) => row.rowCount },
            {
              key: "months",
              header: "Months",
              sortable: true,
              sortValue: (row) => (row.months || []).join(", "),
              render: (row) => (row.months || []).join(", "),
            },
            {
              key: "actions",
              header: "",
              render: (row) => (
                <button type="button" className="text-sm text-loss" onClick={() => remove(row._id)}>
                  Delete
                </button>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
}
