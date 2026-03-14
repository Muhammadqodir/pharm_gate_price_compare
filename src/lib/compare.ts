import Fuse from "fuse.js";
import { ParsedFile, ProductEntry, ComparisonRow } from "@/types";
import { parsePrice } from "./excel";

export function buildProductList(file: ParsedFile): ProductEntry[] {
  if (!file.nameColumn || !file.priceColumn) return [];
  return file.rows
    .map((row) => {
      const name = String(row[file.nameColumn!] ?? "").trim();
      const rawPrice = String(row[file.priceColumn!] ?? "").trim();
      if (!name) return null;
      return {
        name,
        price: parsePrice(rawPrice),
        rawPrice,
        fileId: file.id,
        fileName: file.fileName,
      } as ProductEntry;
    })
    .filter(Boolean) as ProductEntry[];
}

export function compareProducts(
  files: ParsedFile[],
  threshold: number = 0.35
): ComparisonRow[] {
  const validFiles = files.filter((f) => f.nameColumn && f.priceColumn);
  if (validFiles.length < 2) return [];

  // Use first file as the base reference
  const [baseFile, ...otherFiles] = validFiles;
  const baseProducts = buildProductList(baseFile);

  // Build Fuse instances for each other file
  const otherFuses = otherFiles.map((f) => {
    const products = buildProductList(f);
    return {
      file: f,
      products,
      fuse: new Fuse(products, {
        keys: ["name"],
        threshold,
        includeScore: true,
        ignoreLocation: true,
        minMatchCharLength: 2,
      }),
    };
  });

  const rows: ComparisonRow[] = baseProducts.map((baseProduct) => {
    const entries: Record<string, ProductEntry | null> = {
      [baseFile.id]: baseProduct,
    };

    for (const { file, fuse } of otherFuses) {
      const results = fuse.search(baseProduct.name);
      entries[file.id] = results.length > 0 ? results[0].item : null;
    }

    const prices = Object.values(entries)
      .map((e) => e?.price)
      .filter((p): p is number => p !== null && p !== undefined);

    return {
      baseName: baseProduct.name,
      entries,
      lowestPrice: prices.length ? Math.min(...prices) : null,
      highestPrice: prices.length ? Math.max(...prices) : null,
      priceSpread:
        prices.length > 1 ? Math.max(...prices) - Math.min(...prices) : null,
    };
  });

  return rows;
}
