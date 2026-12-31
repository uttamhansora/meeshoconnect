"use client";

import { useEffect, useState } from "react";
import { MonthFilters } from "@/components/MonthFilters";
import { Banner, KpiCard, PageHeader } from "@/components/ui";
import { usePnlQuery } from "@/hooks/usePnlQuery";
import { inrExact } from "@/lib/format";

type AdsRow = {
  campaignId: string;
  deductionDuration: string;
  deductionDate: string;
  adCost: number;
  credits: number;
  totalAdsCost: number;
};

export default function AdsPage() {
  const { months, month, setMonth, basis, setBasis, query, ready } = usePnlQuery();
  const [ads, setAds] = useState<AdsRow[]>([]);
  const [adjustments, setAdjustments] = useState<{ title: string; reason: string; amount: number; date: string }[]>([]);
  const [kpis, setKpis] = useState<Record<string, number>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    fetch(`/api/ads?${query}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not load ads");
        setAds(json.ads || []);
        setAdjustments(json.adjustments || []);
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
      <section className="card table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Campaign</th>
              <th>Spend date</th>
              <th>Deducted on</th>
              <th>Ad cost</th>
              <th>Credits</th>
              <th>Net ads</th>
            </tr>
          </thead>
          <tbody>
            {ads.map((row, index) => (
              <tr key={`${row.campaignId}-${index}`}>
                <td>{row.campaignId}</td>
                <td>{row.deductionDuration}</td>
                <td>{row.deductionDate}</td>
                <td>{inrExact(row.adCost)}</td>
                <td>{inrExact(row.credits)}</td>
                <td>{inrExact(row.totalAdsCost)}</td>
              </tr>
            ))}
            {!ads.length ? (
              <tr>
                <td colSpan={6} className="text-ink-soft">
                  No ads rows in this month.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
      {adjustments.length ? (
        <section className="card mt-5 table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Adjustment</th>
                <th>Date</th>
                <th>Reason</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {adjustments.map((row, index) => (
                <tr key={`${row.title}-${index}`}>
                  <td>{row.title}</td>
                  <td>{row.date}</td>
                  <td>{row.reason}</td>
                  <td>{inrExact(row.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}
