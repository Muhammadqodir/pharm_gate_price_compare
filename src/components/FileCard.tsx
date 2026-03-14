"use client";

import { useCallback, useState } from "react";
import { Upload, X, FileSpreadsheet, ChevronDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ParsedFile } from "@/types";

interface FileCardProps {
  file: ParsedFile;
  onUpdate: (id: string, changes: Partial<ParsedFile>) => void;
  onRemove: (id: string) => void;
  index: number;
}

/** Convert 0-based column index to Excel-style letter: 0→A, 1→B, 25→Z, 26→AA */
function colLetter(i: number): string {
  let s = "";
  let n = i;
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

export function FileCard({ file, onUpdate, onRemove, index }: FileCardProps) {
  return (
    <Card className="relative border-2" style={{ borderColor: file.color }}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white text-xs font-bold"
              style={{ backgroundColor: file.color }}
            >
              {index + 1}
            </div>
            <div className="min-w-0">
              <CardTitle className="text-sm font-semibold truncate max-w-[200px]">
                {file.fileName}
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {file.rows.length} rows · {file.headers.length} columns
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
            onClick={() => onRemove(file.id)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1.5">
          <Label className="text-xs">Product Name Column</Label>
          <Select
            value={file.nameColumn ?? ""}
            onValueChange={(v) => onUpdate(file.id, { nameColumn: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Select column…" />
            </SelectTrigger>
            <SelectContent>
              {file.headers.map((h, i) => (
                <SelectItem key={h} value={h} className="text-xs">
                  <span className="flex items-center gap-2">
                    <span className="inline-flex h-4 min-w-[1.25rem] items-center justify-center rounded bg-muted px-1 font-mono text-[10px] font-semibold text-muted-foreground">
                      {colLetter(i)}
                    </span>
                    {h}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Price Column</Label>
          <Select
            value={file.priceColumn ?? ""}
            onValueChange={(v) => onUpdate(file.id, { priceColumn: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Select column…" />
            </SelectTrigger>
            <SelectContent>
              {file.headers.map((h, i) => (
                <SelectItem key={h} value={h} className="text-xs">
                  <span className="flex items-center gap-2">
                    <span className="inline-flex h-4 min-w-[1.25rem] items-center justify-center rounded bg-muted px-1 font-mono text-[10px] font-semibold text-muted-foreground">
                      {colLetter(i)}
                    </span>
                    {h}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {file.nameColumn && file.priceColumn && (
          <Badge variant="secondary" className="text-xs w-full justify-center">
            ✓ Ready
          </Badge>
        )}
      </CardContent>
    </Card>
  );
}
