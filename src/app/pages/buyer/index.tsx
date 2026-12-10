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

import { Page } from "@/components/shared/Page";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import { Get, Put, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";

import { MasterTable } from "../seller/shared/MasterTable";
import { MasterToolbar } from "../seller/shared/MasterToolbar";
import { exportToExcel, exportToPdf } from "../seller/shared/export";

import { createColumns, exportColumns } from "./columns";
import { mapApiBuyerToBuyer, Buyer } from "./data";

const TABS = [
  { id: "all", label: "All Buyers" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
] as const;

export default function BuyerListPage() {
  const [data, setData] = useState<Buyer[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const [activeTab, setActiveTab] =
    useState<(typeof TABS)[number]["id"]>("all");

  // 1. FETCH BUYERS (Cleaned up to only use the real API)
  const fetchBuyers = async () => {
    setLoading(true);
    try {
      const res = await Get("superadmin/buyer/list", {}, true);
      if (res.data?.success) {
        setData((res.data.data || []).map(mapApiBuyerToBuyer));
      } else {
        toasterrormsg(res.data?.message || "Failed to fetch buyers.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching buyers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuyers();
  }, []);

  // 2. HANDLE APPROVE
  const handleApprove = async (id: string) => {
    try {
      // Create FormData object
      const formData = new FormData();
      formData.append("buyerId", id);
      formData.append("status", "active");

      // Send FormData to backend
      const res = await Put("superadmin/buyer/status", formData, true);

      if (res.data?.success) {
        setData((prev) =>
          prev.map((b) => (b.id === id ? { ...b, status: "active" } : b)),
        );
        toastsuccessmsg("Buyer approved!");
      } else {
        toasterrormsg(res.data?.message || "Failed to approve buyer.");
      }
    } catch (error) {
      toasterrormsg("Failed to approve buyer.");
    }
  };

  // 3. HANDLE REJECT
  const handleReject = async (id: string) => {
    try {
      // Create FormData object
      const formData = new FormData();
      formData.append("buyerId", id);
      formData.append("status", "blocked");

      // Send FormData to backend
      const res = await Put("superadmin/buyer/status", formData, true);

      if (res.data?.success) {
        setData((prev) =>
          prev.map((b) => (b.id === id ? { ...b, status: "blocked" } : b)),
        );
        toastsuccessmsg("Buyer rejected!");
      } else {
        toasterrormsg(res.data?.message || "Failed to reject buyer.");
      }
    } catch (error) {
      toasterrormsg("Failed to reject buyer.");
    }
  };

  const columns = useMemo(() => createColumns(handleApprove, handleReject), []);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (activeTab === "approved" && item.status !== "active") return false;
      if (activeTab === "rejected" && item.status !== "blocked") return false;
      return true;
    });
  }, [data, activeTab]);

  const exportRows = filteredData.map((row) => ({ ...row }));

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    filterFns: { fuzzy: fuzzyFilter },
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
    <Page title="Buyer List">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Buyers"
          createLabel="" // Hides the + button
          searchPlaceholder="Search buyers by name, email, or mobile..."
          table={table}
          showFilters={false}
          onToggleFilters={() => {}}
          onExportExcel={() =>
            exportToExcel(exportRows, exportColumns, "buyers")
          }
          onExportPdf={() =>
            exportToPdf(exportRows, exportColumns, "Buyer List", "buyers")
          }
        />

        {/* Tabs */}
        <div className="dark:border-dark-500 mt-4 mb-4 flex items-center gap-6 border-b border-slate-200 px-(--margin-x)">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`cursor-pointer border-b-2 py-3 text-sm font-medium transition-all ${
                activeTab === tab.id
                  ? "border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-400"
                  : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Table */}
        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading
              ? "Loading buyers..."
              : `No ${activeTab !== "all" ? activeTab : ""} buyers found.`
          }
        />
      </div>
    </Page>
  );
}
