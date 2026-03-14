import * as XLSX from "xlsx";
import { ParsedFile } from "@/types";

const FILE_COLORS = [
  "#3b82f6", // blue
  "#10b981", // emerald
  "#f59e0b", // amber
  "#ef4444", // red
  "#8b5cf6", // violet
  "#06b6d4", // cyan
  "#f97316", // orange
  "#ec4899", // pink
];

/** Convert 0-based column index to Excel letter: 0→A, 1→B … 26→AA */
export function colLetter(i: number): string {
  let s = "";
  let n = i;
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

/** Guess which row is the header: first row that has at least 2 non-empty cells */
function guessHeaderRow(rawRows: string[][]): number {
  for (let i = 0; i < Math.min(rawRows.length, 10); i++) {
    const nonEmpty = rawRows[i].filter((c) => c?.toString().trim()).length;
    if (nonEmpty >= 2) return i;
  }
  return 0;
}

/** Build typed rows + header array from a 2-D raw grid */
export function deriveFromRawRows(
  rawRows: string[][],
  headerRowIndex: number
): { headers: string[]; rows: Record<string, string>[] } {
  if (rawRows.length <= headerRowIndex) return { headers: [], rows: [] };
  const headerRow = rawRows[headerRowIndex];
  const maxCols = Math.max(...rawRows.map((r) => r.length));
  const headers = Array.from({ length: maxCols }, (_, i) => {
    const cell = headerRow[i]?.toString().trim();
    return cell || `(${colLetter(i)})`;
  });
  const rows = rawRows.slice(headerRowIndex + 1).map((row) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = row[i]?.toString() ?? "";
    });
    return obj;
  });
  return { headers, rows };
}

export async function parseExcelFile(
  file: File,
  index: number
): Promise<Omit<ParsedFile, "nameColumn" | "priceColumn">> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        // Raw 2-D array — keeps every row including title/merged rows
        const rawRows = XLSX.utils.sheet_to_json<string[]>(worksheet, {
          header: 1,
          defval: "",
          raw: false,
        });

        const headerRowIndex = guessHeaderRow(rawRows);
        const { headers, rows } = deriveFromRawRows(rawRows, headerRowIndex);

        resolve({
          id: `file-${Date.now()}-${index}`,
          fileName: file.name,
          rawRows,
          headerRowIndex,
          rows,
          headers,
          color: FILE_COLORS[index % FILE_COLORS.length],
        });
      } catch (err) {
        reject(new Error(`Failed to parse ${file.name}: ${err}`));
      }
    };
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsArrayBuffer(file);
  });
}

export function parsePrice(value: string): number | null {
  if (!value) return null;
  const cleaned = value.replace(/[^\d.,\-]/g, "").replace(",", ".");
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

