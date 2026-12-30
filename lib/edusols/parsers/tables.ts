import * as cheerio from "cheerio";

/**
 * Generic HTML-table extractor — the workhorse for Tier-3 scraping.
 * Specific pages (fees, report card, attendance) will get named parsers
 * built on this once the spike maps the real post-login routes.
 * Fixtures: tests/fixtures/edusols/ (REDACTED HTML only).
 */
export function parseTables(html: string): string[][][] {
  const $ = cheerio.load(html);
  const tables: string[][][] = [];
  $("table").each((_, table) => {
    const rows: string[][] = [];
    $(table)
      .find("tr")
      .each((_, tr) => {
        const cells = $(tr)
          .find("th,td")
          .map((_, td) => $(td).text().replace(/\s+/g, " ").trim())
          .get();
        if (cells.length) rows.push(cells);
      });
    if (rows.length) tables.push(rows);
  });
  return tables;
}

export function tablesToRecords(
  tables: string[][][],
): Array<Record<string, string>> {
  const records: Array<Record<string, string>> = [];
  for (const table of tables) {
    const [header, ...rows] = table;
    if (!header?.length) continue;
    for (const row of rows) {
      const rec: Record<string, string> = {};
      header.forEach((h, i) => {
        rec[h || `col${i}`] = row[i] ?? "";
      });
      records.push(rec);
    }
  }
  return records;
}
