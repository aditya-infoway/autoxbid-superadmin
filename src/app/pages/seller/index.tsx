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
import { statusOptions } from "@/app/pages/master/shared/constants";

import { columns, exportColumns } from "./columns";
import { removeSellers, toggleSellerStatus, useSellers } from "./sellerStore";
import type { Seller } from "./sellerStore";

const statusFilterOptions = [{ id: "", label: "All" }, ...statusOptions];

export default function SellerListPage() {
  const navigate = useNavigate();
  const data = useSellers();

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const [showFilters, setShowFilters] = useState(false);
  const [filterName, setFilterName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // Search and filter
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (
        filterName &&
        !item.companyName.toLowerCase().includes(filterName.toLowerCase())
      ) {
        return false;
      }

      if (filterStatus && item.status !== filterStatus) {
        return false;
      }

      return true;
    });
  }, [data, filterName, filterStatus]);

  const handleToggleStatus = (item: Seller) => {
    toggleSellerStatus(item.id);
    toastsuccessmsg("Status updated successfully.");
  };

  const handleDeleteOne = (item: Seller) => {
    removeSellers([item.id]);
    setRowSelection((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
    toastsuccessmsg("Seller deleted successfully.");
  };

  const handleDeleteMany = (rows: { original: Seller }[]) => {
    removeSellers(rows.map((row) => row.original.id));
    setRowSelection({});
    toastsuccessmsg("Selected sellers deleted successfully.");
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
      toggleStatus: (row: Seller) => handleToggleStatus(row),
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
    <Page title="Seller List">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Seller List"
          createLabel="Create Seller"
          searchPlaceholder="Search sellers..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((value) => !value)}
          onCreate={() => navigate("/seller/create")}
          onExportExcel={() => exportToExcel(filteredData, exportColumns, "sellers")}
          onExportPdf={() =>
            exportToPdf(filteredData, exportColumns, "Seller List", "sellers")
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Company Name"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                placeholder="Filter by company name"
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
          emptyMessage="No sellers found. Click Create Seller to add one."
        />
      </div>
    </Page>
  );
}
