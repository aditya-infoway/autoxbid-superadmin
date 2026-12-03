import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  RowSelectionState,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";

import { Page } from "@/components/shared/Page";
import { Input } from "@/components/ui";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import { Get, Delete, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";
import { getCompanyId } from "@/app/pages/master/shared/company";

import { exportToExcel, exportToPdf } from "@/app/pages/master/shared/export";
import { MasterTable } from "@/app/pages/master/shared/MasterTable";
import { MasterToolbar } from "@/app/pages/master/shared/MasterToolbar";

import { columns, exportColumns } from "./columns";
import { mapApiAuctionToAuction } from "./auctionData";
import type { Auction } from "./auctionData";

const statusFilterOptions = [
  { id: "", label: "All" },
  { id: "draft", label: "Draft" },
  { id: "upcoming", label: "Upcoming" },
  { id: "live", label: "Live" },
];

export default function AuctionListPage() {
  const navigate = useNavigate();
  const companyId = getCompanyId();

  const [data, setData] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const [showFilters, setShowFilters] = useState(false);
  const [filterReg, setFilterReg] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // 1. Fetch data from API
  const fetchAuctions = async () => {
    if (!companyId) {
      toasterrormsg("Company ID not found. Please log in again.");
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await Get("master/auction/list", { companyId }, false);
      if (res.data?.success) {
        // Map the DB response to your static Auction interface
        setData((res.data.data || []).map(mapApiAuctionToAuction));
      } else {
        toasterrormsg(res.data?.message || "Failed to fetch auctions.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching auctions.");
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuctions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  // 2. Search and filter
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

  // 3. Delete One (API)
  const handleDeleteOne = async (item: Auction) => {
    try {
      const res = await Delete(
        "seller/auction/delete",
        { auctionId: Number(item.id), companyId },
        false,
      );

      if (res.data?.success) {
        toastsuccessmsg("Auction deleted successfully.");
        setData((prev) => prev.filter((a) => a.id !== item.id));
        setRowSelection((prev) => {
          const next = { ...prev };
          delete next[item.id];
          return next;
        });
      } else {
        toasterrormsg(res.data?.message || "Failed to delete auction.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the auction.");
    }
  };

  // 4. Delete Many (API)
  const handleDeleteMany = async (rows: { original: Auction }[]) => {
    try {
      const responses = await Promise.all(
        rows.map((row) =>
          Delete(
            "seller/auction/delete",
            { auctionId: Number(row.original.id), companyId },
            false,
          ),
        ),
      );

      if (responses.some((res) => !res.data?.success)) {
        toasterrormsg("Some auctions could not be deleted.");
        fetchAuctions();
        return;
      }

      const ids = new Set(rows.map((row) => row.original.id));
      setData((prev) => prev.filter((a) => !ids.has(a.id)));
      setRowSelection({});
      toastsuccessmsg("Selected auctions deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting auctions.");
    }
  };

  // Table Setup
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
                  statusFilterOptions.find(
                    (item) => item.id === filterStatus,
                  ) || statusFilterOptions[0]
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
          emptyMessage={
            loading
              ? "Loading auctions..."
              : "No auctions found. Click Create Auction to add one."
          }
        />
      </div>
    </Page>
  );
}
