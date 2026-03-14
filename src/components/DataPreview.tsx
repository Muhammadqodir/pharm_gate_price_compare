"use client";

import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { colLetter } from "@/lib/excel";
import { cn } from "@/lib/utils";

const PREVIEW_ROWS = 12; // how many raw rows to show

interface DataPreviewProps {
  rawRows: string[][];
  headerRowIndex: number;
  nameColumn: string | null;    // actual header string
  priceColumn: string | null;   // actual header string
  headers: string[];            // derived header names
  onHeaderRowChange: (rowIndex: number) => void;
  onNameColumnChange: (col: string) => void;
  onPriceColumnChange: (col: string) => void;
}

export function DataPreview({
  rawRows,
  headerRowIndex,
  nameColumn,
  priceColumn,
  headers,
  onHeaderRowChange,
  onNameColumnChange,
  onPriceColumnChange,
}: DataPreviewProps) {
  const displayRows = rawRows.slice(0, PREVIEW_ROWS);
  const maxCols = Math.max(...displayRows.map((r) => r.length), 1);
  const colCount = Math.min(maxCols, 20); // cap at 20 cols for readability

  // Map header name → col index
  const nameColIdx = nameColumn ? headers.indexOf(nameColumn) : -1;
  const priceColIdx = priceColumn ? headers.indexOf(priceColumn) : -1;

  /** Cycle a column through: unset → name → price → unset */
  function handleColClick(colIdx: number) {
    const h = headers[colIdx];
    if (!h) return;
    if (nameColIdx === colIdx) {
      // was name → make price
      onNameColumnChange("");
      onPriceColumnChange(h);
    } else if (priceColIdx === colIdx) {
      // was price → unset
      onPriceColumnChange("");
    } else {
      // unset → make name
      onNameColumnChange(h);
    }
  }

  function colRole(colIdx: number): "name" | "price" | null {
    if (colIdx === nameColIdx) return "name";
    if (colIdx === priceColIdx) return "price";
    return null;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-start gap-2 flex-wrap">
        <p className="text-[11px] text-muted-foreground leading-snug">
          <span className="font-medium text-foreground">Click a row</span> to
          set the header row.{" "}
          <span className="font-medium text-foreground">
            Click a column letter
          </span>{" "}
          to assign it:{" "}
          <span className="text-blue-600 font-medium">blue = name</span>
          {" · "}
          <span className="text-emerald-600 font-medium">green = price</span>
          {" · "}click again to clear.
        </p>
      </div>
      <ScrollArea className="rounded-md border bg-background">
        <div className="min-w-max">
          {/* Column letter header strip */}
          <div className="flex border-b bg-muted/60">
            {/* row number gutter */}
            <div className="w-8 shrink-0 border-r" />
            {Array.from({ length: colCount }, (_, ci) => {
              const role = colRole(ci);
              return (
                <button
                  key={ci}
                  title={
                    role === "name"
                      ? "Click to make Price column"
                      : role === "price"
                      ? "Click to clear"
                      : "Click to make Name column"
                  }
                  onClick={() => handleColClick(ci)}
                  className={cn(
                    "w-24 shrink-0 px-1 py-1 text-center font-mono text-[11px] font-semibold transition-colors border-r last:border-r-0",
                    role === "name" &&
                      "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
                    role === "price" &&
                      "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
                    !role &&
                      "text-muted-foreground hover:bg-primary/10 hover:text-primary cursor-pointer"
                  )}
                >
                  {colLetter(ci)}
                  {role && (
                    <span className="ml-1 text-[9px] font-normal">
                      ({role === "name" ? "N" : "P"})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Data rows */}
          {displayRows.map((row, ri) => {
            const isHeader = ri === headerRowIndex;
            const isAboveHeader = ri < headerRowIndex;
            return (
              <div
                key={ri}
                onClick={() => onHeaderRowChange(ri)}
                className={cn(
                  "flex border-b last:border-b-0 cursor-pointer transition-colors",
                  isHeader
                    ? "bg-amber-50 dark:bg-amber-950/30 border-l-2 border-l-amber-400"
                    : isAboveHeader
                    ? "opacity-50 bg-muted/30 hover:opacity-70"
                    : "hover:bg-muted/40"
                )}
                title={
                  isHeader
                    ? "This is the header row (click another row to change)"
                    : "Click to use this as the header row"
                }
              >
                {/* row number gutter */}
                <div
                  className={cn(
                    "w-8 shrink-0 border-r flex items-center justify-center text-[10px] font-mono select-none",
                    isHeader
                      ? "text-amber-600 font-bold bg-amber-100 dark:bg-amber-900/40"
                      : "text-muted-foreground"
                  )}
                >
                  {isHeader ? "H" : ri + 1}
                </div>

                {Array.from({ length: colCount }, (_, ci) => {
                  const cell = row[ci]?.toString() ?? "";
                  const role = colRole(ci);
                  return (
                    <div
                      key={ci}
                      className={cn(
                        "w-24 shrink-0 border-r last:border-r-0 px-1.5 py-1 text-[11px] truncate",
                        isHeader && "font-semibold",
                        role === "name" &&
                          "bg-blue-50 text-blue-900 dark:bg-blue-950/30 dark:text-blue-200",
                        role === "price" &&
                          "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200",
                        !role && isHeader && "text-foreground",
                        !role && !isHeader && "text-muted-foreground"
                      )}
                      title={cell}
                    >
                      {cell || (
                        <span className="text-muted-foreground/40">—</span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}

          {rawRows.length > PREVIEW_ROWS && (
            <div className="py-1.5 px-3 text-[10px] text-muted-foreground bg-muted/30 text-center">
              +{rawRows.length - PREVIEW_ROWS} more rows not shown
            </div>
          )}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      {/* Legend */}
      <div className="flex gap-3 flex-wrap text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-200 border border-amber-400" />
          Header row
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-200 border border-blue-400" />
          Name column
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-200 border border-emerald-400" />
          Price column
        </span>
      </div>
    </div>
  );
}
