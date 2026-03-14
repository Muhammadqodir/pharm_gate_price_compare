export interface ParsedFile {
  id: string;
  fileName: string;
  rawRows: string[][];        // full 2-D array straight from the sheet
  headerRowIndex: number;     // which raw row holds column names
  rows: Record<string, string>[];
  headers: string[];
  nameColumn: string | null;
  priceColumn: string | null;
  color: string;
}

export interface ProductEntry {
  name: string;
  price: number | null;
  rawPrice: string;
  fileId: string;
  fileName: string;
}

export interface ComparisonRow {
  baseName: string;
  entries: Record<string, ProductEntry | null>; // fileId -> entry
  lowestPrice: number | null;
  highestPrice: number | null;
  priceSpread: number | null;
}
