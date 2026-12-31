"use client";

import { useEffect, useState } from "react";
import { DataTable } from "@/components/DataTable";
import { MonthFilters } from "@/components/MonthFilters";
import { Banner, KpiCard, PageHeader } from "@/components/ui";
import { usePnlQuery } from "@/hooks/usePnlQuery";
import { inrExact } from "@/lib/format";

type AdsRow = {
  id: string;
  campaignId: string;
  deductionDuration: string;
  deductionDate: string;
  adCost: number;
  credits: number;
  totalAdsCost: number;
};

type AdjustmentRow = {
  id: string;
  title: string;
  reason: string;
  amount: number;
  date: string;
};

export default function AdsPage() {
  const { months, month, setMonth, basis, setBasis, query, ready } = usePnlQuery();
  const [ads, setAds] = useState<AdsRow[]>([]);
  const [adjustments, setAdjustments] = useState<AdjustmentRow[]>([]);
  const [kpis, setKpis] = useState<Record<string, number>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    fetch(`/api/ads?${query}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not load ads");
        setAds((json.ads || []).map((row: Omit<AdsRow, "id">, index: number) => ({ ...row, id: `${row.campaignId}-${index}` })));
        setAdjustments(
          (json.adjustments || []).map((row: Omit<AdjustmentRow, "id">, index: number) => ({ ...row, id: `${row.title}-${index}` })),
        );
        setKpis(json.kpis || {});
        setError("");
      })
      .catch((err: Error) => setError(err.message));
  }, [query, ready]);

  return (
    <div>
      <PageHeader
        eyebrow="Account costs"
        title="Ads, referral and recoveries"
        subtitle="Ads are not inside order settlement. They are deducted at account level and subtracted once from monthly net profit."
        actions={<MonthFilters months={months} month={month} basis={basis} onMonth={setMonth} onBasis={setBasis} />}
      />
      {error ? <Banner tone="error">{error}</Banner> : null}
      <div className="mb-5 grid gap-3 md:grid-cols-3">
        <KpiCard label="Total ads impact" value={inrExact(kpis.ads)} tone="rose" />
        <KpiCard label="Referral" value={inrExact(kpis.referral)} />
        <KpiCard label="Compensation / recovery" value={inrExact(kpis.compensation)} />
      </div>
      <DataTable
        rows={ads}
        rowKey={(row) => row.id}
        resetKey={query}
        searchPlaceholder="Search campaign or date"
        searchText={(row) => `${row.campaignId} ${row.deductionDuration} ${row.deductionDate}`}
        empty="No ads rows in this month."
        columns={[
          { key: "campaignId", header: "Campaign", sortable: true, sortValue: (row) => row.campaignId, render: (row) => row.campaignId },
          {
            key: "deductionDuration",
            header: "Spend date",
            sortable: true,
            sortValue: (row) => row.deductionDuration,
            render: (row) => row.deductionDuration,
          },
          {
            key: "deductionDate",
            header: "Deducted on",
            sortable: true,
            sortValue: (row) => row.deductionDate,
            render: (row) => row.deductionDate,
          },
          { key: "adCost", header: "Ad cost", align: "right", sortable: true, sortValue: (row) => row.adCost, render: (row) => inrExact(row.adCost) },
          { key: "credits", header: "Credits", align: "right", sortable: true, sortValue: (row) => row.credits, render: (row) => inrExact(row.credits) },
          {
            key: "totalAdsCost",
            header: "Net ads",
            align: "right",
            sortable: true,
            sortValue: (row) => row.totalAdsCost,
            render: (row) => inrExact(row.totalAdsCost),
          },
        ]}
      />
      {adjustments.length ? (
        <div className="mt-5">
          <DataTable
            rows={adjustments}
            rowKey={(row) => row.id}
            resetKey={query}
            searchPlaceholder="Search adjustment"
            searchText={(row) => `${row.title} ${row.reason} ${row.date}`}
            empty="No adjustments in this month."
            columns={[
              { key: "title", header: "Adjustment", sortable: true, sortValue: (row) => row.title, render: (row) => row.title },
              { key: "date", header: "Date", sortable: true, sortValue: (row) => row.date, render: (row) => row.date },
              { key: "reason", header: "Reason", sortable: true, sortValue: (row) => row.reason, render: (row) => row.reason },
              {
                key: "amount",
                header: "Amount",
                align: "right",
                sortable: true,
                sortValue: (row) => row.amount,
                render: (row) => inrExact(row.amount),
              },
            ]}
          />
        </div>
      ) : null}
    </div>
  );
}
