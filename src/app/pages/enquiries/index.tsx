import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useEffect, useMemo, useState } from "react";

import { Page } from "@/components/shared/Page";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import { Get, Put, Delete, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";

import { MasterTable } from "../seller/shared/MasterTable";
import { MasterToolbar } from "../seller/shared/MasterToolbar";
import { exportToExcel, exportToPdf } from "../seller/shared/export";

import { createColumns, exportColumns } from "./columns";
import { mapApiEnquiry, type Enquiry } from "./data";

const TABS = [
  { id: "all", label: "All" },
  { id: "new", label: "New" },
  { id: "resolved", label: "Resolved" },
] as const;

export default function EnquiryListPage() {
  const [data, setData] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("all");

  useEffect(() => {
    (async () => {
      try {
        const res = await Get("master/enquiry/list", {}, true);
        if (res.data?.success)
          setData((res.data.data || []).map(mapApiEnquiry));
        else toasterrormsg(res.data?.message || "Failed to fetch enquiries.");
      } catch {
        toasterrormsg("Something went wrong while fetching enquiries.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleResolve = async (id: string) => {
    try {
      const res = await Put(
        "master/enquiry/status",
        { enquiryId: Number(id), status: "resolved" },
        true,
      );
      if (res.data?.success) {
        setData((p) =>
          p.map((e) => (e.id === id ? { ...e, status: "resolved" } : e)),
        );
        toastsuccessmsg("Marked as resolved.");
      } else toasterrormsg(res.data?.message || "Failed to update.");
    } catch {
      toasterrormsg("Failed to update.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this enquiry?")) return;
    try {
      const res = await Delete(
        "master/enquiry/delete",
        { enquiryId: Number(id) },
        true,
      );
      if (res.data?.success) {
        setData((p) => p.filter((e) => e.id !== id));
        toastsuccessmsg("Enquiry deleted.");
      } else toasterrormsg(res.data?.message || "Failed to delete.");
    } catch {
      toasterrormsg("Failed to delete.");
    }
  };

  const columns = useMemo(() => createColumns(handleResolve, handleDelete), []);
  const rows = useMemo(
    () => data.filter((e) => tab === "all" || e.status === tab),
    [data, tab],
  );

  const table = useReactTable({
    data: rows,
    columns,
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
    <Page title="Contact Enquiries">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Contact Enquiries"
          createLabel=""
          searchPlaceholder="Search by name, email, topic or message..."
          table={table}
          showFilters={false}
          onToggleFilters={() => {}}
          onExportExcel={() => exportToExcel(rows, exportColumns, "enquiries")}
          onExportPdf={() =>
            exportToPdf(rows, exportColumns, "Contact Enquiries", "enquiries")
          }
        />

        <div className="dark:border-dark-500 mt-4 mb-4 flex items-center gap-6 border-b border-slate-200 px-(--margin-x)">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`cursor-pointer border-b-2 py-3 text-sm font-medium transition-all ${
                tab === t.id
                  ? "border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-400"
                  : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading ? "Loading enquiries..." : "No enquiries found."
          }
        />
      </div>
    </Page>
  );
}
