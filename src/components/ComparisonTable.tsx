"use client";

import { useMemo, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { ComparisonRow, ParsedFile } from "@/types";
import { Search, TrendingDown, TrendingUp, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface ComparisonTableProps {
  rows: ComparisonRow[];
  files: ParsedFile[];
}

function formatPrice(price: number | null, raw: string): string {
  if (price === null) return raw || "—";
  return price.toLocaleString("ru-RU", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export function ComparisonTable({ rows, files }: ComparisonTableProps) {
  const [search, setSearch] = useState("");
  const [sortCol, setSortCol] = useState<string>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const validFiles = files.filter((f) => f.nameColumn && f.priceColumn);

  const filtered = useMemo(() => {
    let data = rows;
    if (search.trim()) {
      const q = search.toLowerCase();
      data = data.filter((r) => r.baseName.toLowerCase().includes(q));
    }
    return [...data].sort((a, b) => {
      let av: number | string = 0;
      let bv: number | string = 0;
      if (sortCol === "name") {
        av = a.baseName.toLowerCase();
        bv = b.baseName.toLowerCase();
      } else if (sortCol === "spread") {
        av = a.priceSpread ?? -1;
        bv = b.priceSpread ?? -1;
      } else {
        av = a.entries[sortCol]?.price ?? -1;
        bv = b.entries[sortCol]?.price ?? -1;
      }
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [rows, search, sortCol, sortDir]);

  const toggleSort = (col: string) => {
    if (sortCol === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortCol(col);
      setSortDir("asc");
    }
  };

  const stats = useMemo(() => {
    const matched = rows.filter(
      (r) => Object.values(r.entries).filter(Boolean).length > 1
    ).length;
    return { total: rows.length, matched };
  }, [rows]);

  return (
    <div className="space-y-4">
      {/* Stats row */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-3">
          <Badge variant="outline" className="text-xs gap-1">
            <span className="font-bold text-foreground">{stats.total}</span>{" "}
            products
          </Badge>
          <Badge variant="outline" className="text-xs gap-1">
            <span className="font-bold text-emerald-600">{stats.matched}</span>{" "}
            matched
          </Badge>
          <Badge variant="outline" className="text-xs gap-1">
            <span className="font-bold text-amber-600">
              {stats.total - stats.matched}
            </span>{" "}
            unmatched
          </Badge>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Filter products…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-xs w-56"
          />
        </div>
      </div>

      {/* Table */}
      <ScrollArea className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead
                className="min-w-[220px] cursor-pointer hover:text-foreground select-none sticky left-0 bg-muted/50 z-10"
                onClick={() => toggleSort("name")}
              >
                <span className="flex items-center gap-1">
                  Product Name
                  {sortCol === "name" ? (
                    sortDir === "asc" ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )
                  ) : null}
                </span>
              </TableHead>
              {validFiles.map((f) => (
                <TableHead
                  key={f.id}
                  className="min-w-[140px] cursor-pointer hover:text-foreground select-none"
                  onClick={() => toggleSort(f.id)}
                >
                  <span className="flex items-center gap-1">
                    <span
                      className="inline-block h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: f.color }}
                    />
                    <span className="truncate max-w-[110px]" title={f.fileName}>
                      {f.fileName.replace(/\.(xlsx|xls|csv)$/i, "")}
                    </span>
                    {sortCol === f.id ? (
                      sortDir === "asc" ? (
                        <TrendingUp className="h-3 w-3 shrink-0" />
                      ) : (
                        <TrendingDown className="h-3 w-3 shrink-0" />
                      )
                    ) : null}
                  </span>
                </TableHead>
              ))}
              <TableHead
                className="min-w-[100px] cursor-pointer hover:text-foreground select-none"
                onClick={() => toggleSort("spread")}
              >
                <span className="flex items-center gap-1">
                  Spread
                  {sortCol === "spread" ? (
                    sortDir === "asc" ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )
                  ) : null}
                </span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={validFiles.length + 2}
                  className="text-center text-muted-foreground py-10"
                >
                  No results found
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((row, i) => {
                const prices = validFiles
                  .map((f) => row.entries[f.id]?.price)
                  .filter((p): p is number => p != null);
                const minPrice = prices.length ? Math.min(...prices) : null;
                const maxPrice = prices.length ? Math.max(...prices) : null;
                const allMatched = validFiles.every(
                  (f) => row.entries[f.id] != null
                );

                return (
                  <TableRow
                    key={i}
                    className={cn(
                      "transition-colors",
                      !allMatched && "bg-amber-50/40 dark:bg-amber-950/10"
                    )}
                  >
                    <TableCell className="font-medium text-sm sticky left-0 bg-background border-r">
                      <div className="flex items-center gap-2">
                        {!allMatched && (
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                        )}
                        {row.baseName}
                      </div>
                    </TableCell>
                    {validFiles.map((f) => {
                      const entry = row.entries[f.id];
                      const isMin =
                        entry?.price != null && entry.price === minPrice;
                      const isMax =
                        entry?.price != null &&
                        entry.price === maxPrice &&
                        minPrice !== maxPrice;
                      return (
                        <TableCell key={f.id} className="text-sm">
                          {entry ? (
                            <span
                              className={cn(
                                "font-mono",
                                isMin &&
                                  "text-emerald-600 font-semibold",
                                isMax && "text-red-500"
                              )}
                            >
                              {isMin && prices.length > 1 && (
                                <TrendingDown className="inline h-3 w-3 mr-1" />
                              )}
                              {isMax && prices.length > 1 && (
                                <TrendingUp className="inline h-3 w-3 mr-1" />
                              )}
                              {formatPrice(entry.price, entry.rawPrice)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-xs italic">
                              not found
                            </span>
                          )}
                        </TableCell>
                      );
                    })}
                    <TableCell className="text-sm font-mono">
                      {row.priceSpread != null && row.priceSpread > 0 ? (
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs",
                            row.priceSpread > 0
                              ? "border-amber-300 text-amber-700 bg-amber-50"
                              : ""
                          )}
                        >
                          {formatPrice(row.priceSpread, "")}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      <p className="text-xs text-muted-foreground">
        Showing {filtered.length} of {rows.length} products ·{" "}
        <span className="text-emerald-600">Green = lowest price</span> ·{" "}
        <span className="text-red-500">Red = highest price</span> ·{" "}
        <span className="text-amber-600">Amber row = not found in all files</span>
      </p>
    </div>
  );
}
