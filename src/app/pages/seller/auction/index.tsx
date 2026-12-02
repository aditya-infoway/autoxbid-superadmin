import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  RowSelectionState,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";

import { Page } from "@/components/shared/Page";
import { Input } from "@/components/ui";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import { toastsuccessmsg } from "@/ApiHelper";
import { exportToExcel, exportToPdf } from "@/app/pages/master/shared/export";
import { MasterTable } from "@/app/pages/master/shared/MasterTable";
import { MasterToolbar } from "@/app/pages/master/shared/MasterToolbar";

import { columns, exportColumns } from "./columns";
import { removeAuctions, useAuctions } from "./auctionData";
import type { Auction } from "./auctionData";

const statusFilterOptions = [
  { id: "", label: "All" },
  { id: "draft", label: "Draft" },
  { id: "upcoming", label: "Upcoming" },
  { id: "live", label: "Live" },
];

export default function AuctionListPage() {
  const navigate = useNavigate();
  const data = useAuctions();

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const [showFilters, setShowFilters] = useState(false);
  const [filterReg, setFilterReg] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // Search and filter
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (
        filterReg &&
        !item.registrationNo.toLowerCase().includes(filterReg.toLowerCase())
      ) {
        return false;
      }

      if (filterStatus && item.status !== filterStatus) {
        return false;
      }

      return true;
    });
  }, [data, filterReg, filterStatus]);

  const handleDeleteOne = (item: Auction) => {
    removeAuctions([item.id]);
    setRowSelection((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
    toastsuccessmsg("Auction deleted successfully.");
  };

  const handleDeleteMany = (rows: { original: Auction }[]) => {
    removeAuctions(rows.map((row) => row.original.id));
    setRowSelection({});
    toastsuccessmsg("Selected auctions deleted successfully.");
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      globalFilter,
      sorting,
      rowSelection,
    },
    enableRowSelection: true,
    getRowId: (row) => row.id,

    meta: {
      deleteRow: (row) => handleDeleteOne(row.original),
      deleteRows: (rows) => handleDeleteMany(rows),
    },

    filterFns: {
      fuzzy: fuzzyFilter,
    },

    globalFilterFn: fuzzyFilter,
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,

    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <Page title="Auction List">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Auction List"
          createLabel="Create Auction"
          searchPlaceholder="Search auctions..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((value) => !value)}
          onCreate={() => navigate("/seller/auction/create")}
          onExportExcel={() =>
            exportToExcel(filteredData, exportColumns, "auctions")
          }
          onExportPdf={() =>
            exportToPdf(filteredData, exportColumns, "Auction List", "auctions")
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Registration No."
                value={filterReg}
                onChange={(e) => setFilterReg(e.target.value)}
                placeholder="Filter by registration number"
              />

              <Listbox
                data={statusFilterOptions}
                value={
                  statusFilterOptions.find((item) => item.id === filterStatus) ||
                  statusFilterOptions[0]
                }
                onChange={(item) => setFilterStatus(item.id)}
                label="Status"
                placeholder="All statuses"
                displayField="label"
              />
            </div>
          }
        />

        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage="No auctions found. Click Create Auction to add one."
        />
      </div>
    </Page>
  );
}
