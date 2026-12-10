// Converts .xls / .csv to .xlsx in the browser so the backend (xlsx only) can read it.
export const IMPORT_EXT = /\.(xlsx|xls|csv)$/i;

export async function toXlsxFile(file: File): Promise<File> {
  if (/\.xlsx$/i.test(file.name)) return file;

  const XLSX = await import("xlsx");
  const isCsv = /\.csv$/i.test(file.name);

  // csv: raw keeps every cell as text, so dd-mm-yyyy is not misread as mm-dd
  const src = XLSX.read(await file.arrayBuffer(), {
    type: "array",
    raw: isCsv,
  });
  const sheet = src.Sheets["Auctions"] ?? src.Sheets[src.SheetNames[0]];
  if (!sheet) throw new Error("The file has no sheet.");

  // blankrows keeps row numbers the same as the user's file
  const rows = XLSX.utils.sheet_to_json<any[]>(sheet, {
    header: 1,
    raw: true,
    defval: null,
    blankrows: true,
  });

  const out = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(out, XLSX.utils.aoa_to_sheet(rows), "Auctions");
  const buf = XLSX.write(out, { type: "array", bookType: "xlsx" });

  return new File([buf], file.name.replace(/\.(xls|csv)$/i, ".xlsx"), {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
