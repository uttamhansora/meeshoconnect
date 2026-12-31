"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search } from "lucide-react";
import { useMemo, useState } from "react";

export type DataColumn<T> = {
  key: string;
  header: string;
  sortable?: boolean;
  align?: "left" | "right";
  className?: string;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
};

type Props<T> = {
  rows: T[];
  columns: DataColumn<T>[];
  rowKey: (row: T) => string;
  searchPlaceholder?: string;
  searchText?: (row: T) => string;
  empty?: string;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
  resetKey?: string;
};

function compare(left: string | number, right: string | number) {
  if (typeof left === "number" && typeof right === "number") return left - right;
  return String(left).localeCompare(String(right), "en", { numeric: true, sensitivity: "base" });
}

function pageList(current: number, total: number) {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const items: Array<number | "…"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) items.push("…");
  for (let page = start; page <= end; page += 1) items.push(page);
  if (end < total - 1) items.push("…");
  items.push(total);
  return items;
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  searchPlaceholder = "Search table",
  searchText,
  empty = "No rows to show.",
  defaultPageSize = 25,
  pageSizeOptions = [10, 25, 50, 100],
  toolbar,
  footer,
  resetKey = "",
}: Props<T>) {
  const [search, setSearch] = useState("");
  const [pageState, setPageState] = useState({ key: "", page: 1 });
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [sortKey, setSortKey] = useState("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const filterKey = `${search}|${pageSize}|${resetKey}|${rows.length}`;
  const page = pageState.key === filterKey ? pageState.page : 1;

  function setPage(next: number) {
    setPageState({ key: filterKey, page: next });
  }

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const searched = !query
      ? rows
      : rows.filter((row) => (searchText ? searchText(row) : "").toLowerCase().includes(query));
    if (!sortKey) return searched;
    const column = columns.find((item) => item.key === sortKey);
    if (!column?.sortValue) return searched;
    return [...searched].sort((left, right) => {
      const result = compare(column.sortValue!(left), column.sortValue!(right));
      return sortDir === "asc" ? result : -result;
    });
  }, [rows, search, searchText, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = filtered.length ? (currentPage - 1) * pageSize : 0;
  const visible = filtered.slice(start, start + pageSize);
  const from = filtered.length ? start + 1 : 0;
  const to = start + visible.length;

  function toggleSort(column: DataColumn<T>) {
    if (!column.sortable || !column.sortValue) return;
    if (sortKey === column.key) {
      setSortDir((value) => (value === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(column.key);
    setSortDir("asc");
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-line px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {searchText ? (
            <label className="relative min-w-56 flex-1">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-full border border-line bg-paper py-2 pl-9 pr-4 text-sm"
              />
            </label>
          ) : null}
          {toolbar}
        </div>
        <div className="text-xs text-ink-soft">
          {filtered.length} row{filtered.length === 1 ? "" : "s"}
        </div>
      </div>

      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key} className={column.align === "right" ? "text-right" : ""}>
                  {column.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(column)}
                      className={`inline-flex items-center gap-1 ${column.align === "right" ? "ml-auto" : ""}`}
                    >
                      {column.header}
                      <span className="text-[10px] text-ink-soft">
                        {sortKey === column.key ? (sortDir === "asc" ? "▲" : "▼") : "↕"}
                      </span>
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((column) => (
                  <td key={column.key} className={`${column.align === "right" ? "text-right" : ""} ${column.className || ""}`}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
            {!visible.length ? (
              <tr>
                <td colSpan={columns.length} className="py-10 text-center text-ink-soft">
                  {empty}
                </td>
              </tr>
            ) : null}
          </tbody>
          {footer ? <tfoot>{footer}</tfoot> : null}
        </table>
      </div>

      <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3 text-sm text-ink-soft">
          <span>
            Showing {from}–{to} of {filtered.length}
          </span>
          <label className="flex items-center gap-2">
            Rows
            <select
              value={pageSize}
              onChange={(event) => setPageSize(Number(event.target.value))}
              className="rounded-full border border-line bg-paper px-3 py-1.5 text-sm text-ink"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <PagerButton label="First page" disabled={currentPage <= 1} onClick={() => setPage(1)}>
            <ChevronsLeft size={16} />
          </PagerButton>
          <PagerButton label="Previous page" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
            <ChevronLeft size={16} />
          </PagerButton>
          {pageList(currentPage, totalPages).map((item, index) =>
            item === "…" ? (
              <span key={`ellipsis-${index}`} className="px-2 text-sm text-ink-soft">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => setPage(item)}
                className={`grid h-9 min-w-9 place-items-center rounded-full px-2 text-sm ${
                  item === currentPage ? "bg-ink text-white" : "border border-line bg-card text-ink"
                }`}
              >
                {item}
              </button>
            ),
          )}
          <PagerButton label="Next page" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>
            <ChevronRight size={16} />
          </PagerButton>
          <PagerButton label="Last page" disabled={currentPage >= totalPages} onClick={() => setPage(totalPages)}>
            <ChevronsRight size={16} />
          </PagerButton>
        </div>
      </div>
    </section>
  );
}

function PagerButton({
  children,
  label,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-9 w-9 place-items-center rounded-full border border-line bg-card text-ink disabled:opacity-40"
    >
      {children}
    </button>
  );
}
