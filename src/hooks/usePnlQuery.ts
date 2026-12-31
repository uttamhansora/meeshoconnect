"use client";

import { useEffect, useMemo, useState } from "react";

export function usePnlQuery() {
  const [months, setMonths] = useState<string[]>([]);
  const [month, setMonth] = useState("all");
  const [basis, setBasis] = useState<"order" | "payment">("order");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    fetch("/api/months")
      .then((res) => res.json())
      .then((data) => {
        const list = (data.months || []) as string[];
        setMonths(list);
        if (list.length) setMonth(list.at(-1) || "all");
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  const query = useMemo(() => {
    const params = new URLSearchParams();
    params.set("month", month);
    params.set("basis", basis);
    return params.toString();
  }, [month, basis]);

  return { months, month, setMonth, basis, setBasis, query, ready };
}
