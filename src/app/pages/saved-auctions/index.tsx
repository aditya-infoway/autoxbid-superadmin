// SavedAuctionsPage.tsx
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useEffect, useState } from "react";

import { Page } from "@/components/shared/Page";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import { Get, toasterrormsg } from "@/ApiHelper";

import { MasterTable } from "../seller/shared/MasterTable";
import { MasterToolbar } from "../seller/shared/MasterToolbar";
import { exportToExcel, exportToPdf } from "../seller/shared/export";

import { columns, exportColumns } from "./columns";
import { mapApiSavedToSaved, type SavedAuction } from "./data";

export default function SavedAuctionsPage() {
  const [data, setData] = useState<SavedAuction[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await Get("master/wishlist/list", {}, true);
        if (res.data?.success) setData(mapApiSavedToSaved(res.data.data || []));
        else
          toasterrormsg(res.data?.message || "Failed to fetch saved auctions.");
      } catch {
        toasterrormsg("Something went wrong while fetching saved auctions.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const table = useReactTable({
    data,
    columns, // Using the static columns
    state: { globalFilter, sorting },
    getRowId: (row) => row.id,
    filterFns: { fuzzy: fuzzyFilter },
    globalFilterFn: fuzzyFilter,
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <Page title="Saved Auctions">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Saved Auctions"
          createLabel=""
          searchPlaceholder="Search by buyer, mobile or vehicle..."
          table={table}
          showFilters={false}
          onToggleFilters={() => {}}
          onExportExcel={() => exportToExcel(data, exportColumns, "saved-auctions")}
          onExportPdf={() => exportToPdf(data, exportColumns, "Saved Auctions", "saved-auctions")}
        />
        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading
              ? "Loading saved auctions..."
              : "No buyers have saved an auction yet."
          }
        />
      </div>
    </Page>
  );
}