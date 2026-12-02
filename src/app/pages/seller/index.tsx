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
import { Get, Put, Delete, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";

import { getCompanyId } from "./shared/company";
import { exportToExcel, exportToPdf } from "./shared/export";
import { MasterTable } from "./shared/MasterTable";
import { MasterToolbar } from "./shared/MasterToolbar";
import { statusOptions } from "./shared/constants";

import { createColumns, exportColumns } from "./columns";
import { mapApiSellerToSeller, Seller } from "./data";

export default function SellerListPage() {
  const navigate = useNavigate();
  const companyId = getCompanyId();

  const [data, setData] = useState<Seller[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const [showFilters, setShowFilters] = useState(false);
  const [filterCompanyType, setFilterCompanyType] = useState("");
  const [filterName, setFilterName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const fetchSellers = async () => {
    if (!companyId) {
      toasterrormsg("Company ID not found. Please log in again.");
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await Get("master/seller/list", { companyId }, false);
      if (res.data?.success) {
        setData((res.data.data || []).map(mapApiSellerToSeller));
      } else {
        toasterrormsg(res.data?.message || "Failed to fetch sellers.");
      }
    } catch {
      toasterrormsg("Something went wrong while fetching sellers.");
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSellers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  const columns = useMemo(() => createColumns(), []);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (filterCompanyType && item.companyType !== filterCompanyType)
        return false;
      if (filterStatus && item.status !== filterStatus) return false;
      if (
        filterName &&
        !item.companyName.toLowerCase().includes(filterName.toLowerCase())
      )
        return false;
      return true;
    });
  }, [data, filterCompanyType, filterName, filterStatus]);

  const exportRows = filteredData.map((row) => ({ ...row }));

  const handleToggleStatus = async (item: Seller) => {
    const newStatus: Seller["status"] =
      item.status === "active" ? "inactive" : "active";
    const setStatus = (status: Seller["status"]) =>
      setData((prev) =>
        prev.map((v) => (v.id === item.id ? { ...v, status } : v)),
      );
    setStatus(newStatus);
    try {
      const res = await Put(
        "master/seller/status",
        { sellerId: Number(item.id), companyId, status: newStatus },
        false,
      );
      if (res.data?.success) {
        toastsuccessmsg(res.data?.message || "Status updated.");
      } else {
        setStatus(item.status);
        toasterrormsg(res.data?.message || "Failed to update status.");
      }
    } catch {
      setStatus(item.status);
      toasterrormsg("Something went wrong while updating status.");
    }
  };

  const handleDeleteOne = async (row: { original: Seller }) => {
    try {
      const res = await Delete(
        "master/seller/delete",
        { sellerId: Number(row.original.id), companyId },
        false,
      );
      if (res.data?.success) {
        toastsuccessmsg(res.data?.message || "Seller deleted.");
        setData((prev) => prev.filter((s) => s.id !== row.original.id));
      } else {
        toasterrormsg(res.data?.message || "Failed to delete seller.");
      }
    } catch {
      toasterrormsg("Something went wrong while deleting the seller.");
    }
  };

  const handleDeleteMany = async (rows: { original: Seller }[]) => {
    try {
      const responses = await Promise.all(
        rows.map((r) =>
          Delete(
            "master/seller/delete",
            { sellerId: Number(r.original.id), companyId },
            false,
          ),
        ),
      );
      if (responses.some((r) => !r.data?.success)) {
        toasterrormsg("Some sellers could not be deleted.");
        fetchSellers();
        return;
      }
      const ids = new Set(rows.map((r) => r.original.id));
      setData((prev) => prev.filter((s) => !ids.has(s.id)));
      setRowSelection({});
      toastsuccessmsg("Selected sellers deleted successfully.");
    } catch {
      toasterrormsg("Something went wrong while deleting sellers.");
    }
  };

  const handleEdit = (row: Seller) => {
    navigate(`/master/seller/create?sellerId=${row.id}`);
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      toggleStatus: (row: Seller) => handleToggleStatus(row),
      deleteRow: (row: { original: Seller }) => handleDeleteOne(row),
      deleteRows: (rows: { original: Seller }[]) => handleDeleteMany(rows),
      // Name matters — matches createRowActions default
      openEditDrawer: (row: Seller) => handleEdit(row),
    },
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

  const companyTypeFilter = [
    { id: "", label: "All" },
    ...["Bank", "NBFC", "Financial Institution"].map((t) => ({
      id: t,
      label: t,
    })),
  ];
  const statusFilterData = [{ id: "", label: "All" }, ...statusOptions];

  return (
    <Page title="Seller List">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Seller"
          createLabel="Add Seller"
          searchPlaceholder="Search sellers..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => navigate("/master/seller/create")}
          onExportExcel={() =>
            exportToExcel(exportRows, exportColumns, "sellers")
          }
          onExportPdf={() =>
            exportToPdf(exportRows, exportColumns, "Seller List", "sellers")
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Listbox
                data={companyTypeFilter}
                value={
                  companyTypeFilter.find((i) => i.id === filterCompanyType) ||
                  companyTypeFilter[0]
                }
                onChange={(item) => setFilterCompanyType(item.id)}
                label="Company Type"
                placeholder="All types"
                displayField="label"
              />
              <Input
                label="Company Name"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                placeholder="Filter by company name"
              />
              <Listbox
                data={statusFilterData}
                value={
                  statusFilterData.find((i) => i.id === filterStatus) ||
                  statusFilterData[0]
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
              ? "Loading sellers..."
              : "No sellers found. Click Add Seller to create one."
          }
        />
      </div>
    </Page>
  );
}
