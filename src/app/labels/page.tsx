"use client";

import { useEffect, useState } from "react";
import { DataTable } from "@/components/DataTable";
import { Banner, PageHeader } from "@/components/ui";

const DEFAULT_REVIEW =
  "Please share your review for this order. Your feedback helps us improve and helps other customers.";

type LabelRow = {
  page: number;
  customerName: string;
  message: string;
  review: string;
};

export default function LabelsPage() {
  const [file, setFile] = useState<File | null>(null);
  const [review, setReview] = useState(DEFAULT_REVIEW);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [labels, setLabels] = useState<LabelRow[]>([]);
  const [pdfUrl, setPdfUrl] = useState("");

  useEffect(() => {
    const saved = window.localStorage.getItem("meesho-label-review");
    if (!saved) return;
    const timer = window.setTimeout(() => setReview(saved), 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function processLabels() {
    if (!file) {
      setError("Choose a Meesho label PDF first.");
      return;
    }
    setBusy(true);
    setError("");
    window.localStorage.setItem("meesho-label-review", review);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("review", review);
      const res = await fetch("/api/labels", { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not process labels");
      setLabels(json.labels || []);
      const binary = atob(json.pdfBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      setPdfUrl(URL.createObjectURL(new Blob([bytes], { type: "application/pdf" })));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process labels");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Shipping labels"
        title="Add thank-you and review boxes"
        subtitle="Upload the Meesho label PDF. Each page gets a thank-you box with the customer name, plus a review box using the description you write below."
      />
      {error ? <Banner tone="error">{error}</Banner> : null}

      <section className="card p-5">
        <label className="block text-sm font-medium">
          Review description
          <textarea
            value={review}
            onChange={(event) => setReview(event.target.value)}
            rows={4}
            maxLength={280}
            placeholder="Write the review message to print on every label"
            className="mt-2 w-full rounded-2xl border border-line bg-paper px-4 py-3 text-sm"
          />
        </label>
        <div className="mt-1 text-xs text-ink-soft">{review.trim().length}/280 characters. Leave empty to print only the thank-you box.</div>

        <input
          type="file"
          accept="application/pdf,.pdf"
          className="mt-4 block w-full text-sm"
          onChange={(event) => setFile(event.target.files?.[0] || null)}
        />
        <button
          type="button"
          disabled={busy}
          onClick={processLabels}
          className="mt-4 rounded-full bg-rose px-5 py-2.5 text-sm text-white disabled:opacity-50"
        >
          {busy ? "Adding boxes…" : "Create labels"}
        </button>
      </section>

      {labels.length ? (
        <section className="card mt-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl">{labels.length} labels ready</h2>
            {pdfUrl ? (
              <a href={pdfUrl} download="meesho-labels-thank-you.pdf" className="rounded-full bg-ink px-4 py-2 text-sm text-white">
                Download PDF
              </a>
            ) : null}
          </div>
          <div className="mt-3">
            <DataTable
              rows={labels}
              rowKey={(row) => String(row.page)}
              searchPlaceholder="Search customer or page"
              searchText={(row) => `${row.page} ${row.customerName} ${row.message} ${row.review}`}
              empty="No labels yet."
              defaultPageSize={10}
              columns={[
                { key: "page", header: "Page", sortable: true, sortValue: (row) => row.page, render: (row) => row.page },
                { key: "customerName", header: "Customer", sortable: true, sortValue: (row) => row.customerName, render: (row) => row.customerName },
                { key: "message", header: "Thank you", render: (row) => row.message },
                { key: "review", header: "Review", render: (row) => row.review || "—" },
              ]}
            />
          </div>
          {pdfUrl ? <iframe title="Thank you labels preview" src={pdfUrl} className="mt-4 h-[720px] w-full rounded-2xl border border-line" /> : null}
        </section>
      ) : null}
    </div>
  );
}
