"use client";

import { useState, useCallback } from "react";
import { FileCard } from "@/components/FileCard";
import { DropZone } from "@/components/DropZone";
import { ComparisonTable } from "@/components/ComparisonTable";
import { ParsedFile, ComparisonRow } from "@/types";
import { parseExcelFile } from "@/lib/excel";
import { compareProducts } from "@/lib/compare";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { LoadingOverlay } from "@/components/LoadingOverlay";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  GitCompare,
  Pill,
  RefreshCw,
  Info,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export default function Home() {
  const [files, setFiles] = useState<ParsedFile[]>([]);
  const [results, setResults] = useState<ComparisonRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [parseLabel, setParseLabel] = useState("");
  const [threshold, setThreshold] = useState(0.35);
  const [showSettings, setShowSettings] = useState(false);

  const handleFiles = useCallback(
    async (newFiles: File[]) => {
      setError(null);
      setLoading(true);
      setProgress(0);
      try {
        const parsed: ParsedFile[] = [];
        for (let i = 0; i < newFiles.length; i++) {
          setParseLabel(
            `Reading "${newFiles[i].name}" (${i + 1} / ${newFiles.length})`
          );
          setProgress(Math.round((i / newFiles.length) * 100));
          // yield to the renderer so the label appears before the heavy parse
          await new Promise((r) => setTimeout(r, 30));
          const base = await parseExcelFile(newFiles[i], files.length + i);
          parsed.push({ ...base, nameColumn: null, priceColumn: null });
          setProgress(Math.round(((i + 1) / newFiles.length) * 100));
        }
        setFiles((prev) => [...prev, ...parsed]);
        setResults(null);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Failed to parse file.");
      } finally {
        setLoading(false);
        setProgress(0);
        setParseLabel("");
      }
    },
    [files.length]
  );

  const updateFile = useCallback(
    (id: string, changes: Partial<ParsedFile>) => {
      setFiles((prev) =>
        prev.map((f) => (f.id === id ? { ...f, ...changes } : f))
      );
      setResults(null);
    },
    []
  );

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
    setResults(null);
  }, []);

  const readyFiles = files.filter((f) => f.nameColumn && f.priceColumn);
  const canCompare = readyFiles.length >= 2;

  const handleCompare = async () => {
    setError(null);
    setComparing(true);
    // Let the overlay render before the synchronous heavy work
    await new Promise((r) => setTimeout(r, 80));
    try {
      const rows = compareProducts(files, threshold);
      // Hold at 100% briefly so the user sees completion
      await new Promise((r) => setTimeout(r, 400));
      setResults(rows);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Comparison failed.");
    } finally {
      setComparing(false);
    }
  };

  const handleReset = () => {
    setFiles([]);
    setResults(null);
    setError(null);
  };

  return (
    <TooltipProvider>
      <LoadingOverlay
        show={loading}
        mode="parse"
        progress={progress}
        label={parseLabel}
      />
      <LoadingOverlay show={comparing} mode="compare" />
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/30">
        {/* Header */}
        <header className="border-b bg-background/80 backdrop-blur sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Pill className="h-4 w-4" />
              </div>
              <div>
                <h1 className="text-sm font-bold leading-none">
                  PharmPrice Compare
                </h1>
                <p className="text-[10px] text-muted-foreground leading-none mt-0.5">
                  Multi-file pharmaceutical price comparison
                </p>
              </div>
            </div>
            {files.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="text-xs gap-1.5 text-muted-foreground"
                onClick={handleReset}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Start over
              </Button>
            )}
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
          {/* Step 1 – Upload */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge className="h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px]">
                1
              </Badge>
              <h2 className="text-sm font-semibold">Upload price files</h2>
            </div>
            <DropZone onFiles={handleFiles} disabled={loading || comparing} />
            {error && (
              <p className="text-xs text-destructive bg-destructive/10 rounded px-3 py-2">
                {error}
              </p>
            )}
          </section>

          {/* Step 2 – Configure columns */}
          {files.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Badge className="h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px]">
                  2
                </Badge>
                <h2 className="text-sm font-semibold">
                  Map name &amp; price columns
                </h2>
                <span className="text-xs text-muted-foreground">
                  ({readyFiles.length}/{files.length} ready)
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {files.map((f, i) => (
                  <FileCard
                    key={f.id}
                    file={f}
                    index={i}
                    onUpdate={updateFile}
                    onRemove={removeFile}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Step 3 – Compare */}
          {files.length >= 2 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Badge className="h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px]">
                  3
                </Badge>
                <h2 className="text-sm font-semibold">Run comparison</h2>
              </div>

              {/* Settings toggle */}
              <div className="rounded-lg border bg-muted/30 p-3 space-y-3">
                <button
                  className="flex w-full items-center justify-between text-xs font-medium"
                  onClick={() => setShowSettings((s) => !s)}
                >
                  <span className="flex items-center gap-1.5">
                    <Info className="h-3.5 w-3.5 text-muted-foreground" />
                    Fuzzy matching settings
                  </span>
                  {showSettings ? (
                    <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  )}
                </button>

                {showSettings && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs flex items-center gap-1.5">
                        Match sensitivity
                        <Tooltip>
                          <TooltipTrigger className="cursor-help">
                            <Info className="h-3 w-3 text-muted-foreground" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs text-xs">
                            Lower = stricter matching (fewer false positives).
                            Higher = more lenient (catches more variations but
                            may produce wrong matches). Default 0.35 works well
                            for most pharma catalogs.
                          </TooltipContent>
                        </Tooltip>
                      </Label>
                      <span className="text-xs font-mono bg-background border rounded px-2 py-0.5">
                        {threshold}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={0.8}
                      step={0.05}
                      value={threshold}
                      onChange={(e) => setThreshold(Number(e.target.value))}
                      className="w-full accent-primary h-1.5"
                    />
                    <div className="flex justify-between text-[10px] text-muted-foreground">
                      <span>Strict</span>
                      <span>Lenient</span>
                    </div>
                  </div>
                )}
              </div>

              <Button
                onClick={handleCompare}
                disabled={!canCompare || comparing}
                className="gap-2"
                size="lg"
              >
                <GitCompare className="h-4 w-4" />
                Compare prices
              </Button>

              {!canCompare && (
                <p className="text-xs text-muted-foreground">
                  Configure name &amp; price columns for at least 2 files to
                  compare.
                </p>
              )}
            </section>
          )}

          {/* Results */}
          {results && (
            <>
              <Separator />
              <section className="space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className="h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px]">
                    4
                  </Badge>
                  <h2 className="text-sm font-semibold">Comparison results</h2>
                  <div className="flex gap-2 ml-1 flex-wrap">
                    {files
                      .filter((f) => f.nameColumn && f.priceColumn)
                      .map((f) => (
                        <span
                          key={f.id}
                          className="flex items-center gap-1 text-xs text-muted-foreground"
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: f.color }}
                          />
                          {f.fileName.replace(/\.(xlsx|xls|csv)$/i, "")}
                        </span>
                      ))}
                  </div>
                </div>
                <ComparisonTable rows={results} files={files} />
              </section>
            </>
          )}
        </main>

        <footer className="text-center text-xs text-muted-foreground py-6 border-t mt-12">
          PharmPrice Compare · All processing happens in your browser — no data
          is uploaded
        </footer>
      </div>
    </TooltipProvider>
  );
}
