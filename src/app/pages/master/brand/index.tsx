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
import { Input } from "@/components/ui";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import {
  Get,
  Post,
  Put,
  Delete,
  toastsuccessmsg,
  toasterrormsg,
} from "@/ApiHelper";

import { exportToExcel, exportToPdf } from "../shared/export";
import { MasterTable } from "../shared/MasterTable";
import { MasterToolbar } from "../shared/MasterToolbar";
import { statusOptions } from "../shared/constants";

import { BrandDrawer } from "./brandDrawer";
import { columns, exportColumns } from "./columns";
import { emptyBrand, mapApiBrandToBrand, Brand } from "./data";

export default function BrandPage() {
  const [data, setData] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);

  const [showFilters, setShowFilters] = useState(false);
  const [filterName, setFilterName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // Fetch all brands
  const fetchAll = async () => {
    setLoading(true);

    try {
      const response = await Get("master/brand/list", {}, false);

      if (response.data?.success) {
        setData((response.data.data || []).map(mapApiBrandToBrand));
      } else {
        toasterrormsg(response.data?.message || "Failed to fetch brands.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching brand data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  // Search and filter
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (
        filterName &&
        !item.brandName.toLowerCase().includes(filterName.toLowerCase())
      ) {
        return false;
      }

      if (filterStatus && item.status !== filterStatus) {
        return false;
      }

      return true;
    });
  }, [data, filterName, filterStatus]);

  // Create or update brand
  const handleSave = async (item: Brand) => {
    try {
      const formData = new FormData();

      formData.append("brandName", item.brandName);
      formData.append("status", item.status);

      if (item.logoFile) {
        formData.append("logo", item.logoFile);
      }

      if (item.id) {
        formData.append("brandId", String(item.id));

        const response = await Put("master/brand/update", formData, true);

        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Brand updated successfully.",
          );

          setDrawerOpen(false);
          setEditing(null);
          fetchAll();
        } else {
          toasterrormsg(response.data?.message || "Failed to update brand.");
        }
      } else {
        const response = await Post("master/brand/create", formData, true);

        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Brand created successfully.",
          );

          setDrawerOpen(false);
          setEditing(null);
          fetchAll();
        } else {
          toasterrormsg(response.data?.message || "Failed to create brand.");
        }
      }
    } catch (error) {
      toasterrormsg("Something went wrong while saving the brand.");
    }
  };

  // Toggle status from table (optimistic update, revert on failure)
  const handleToggleStatus = async (item: Brand) => {
    const newStatus = item.status === "active" ? "inactive" : "active";

    setData((prev) =>
      prev.map((b) => (b.id === item.id ? { ...b, status: newStatus } : b)),
    );

    try {
      const formData = new FormData();
      formData.append("brandId", String(item.id));
      formData.append("brandName", item.brandName);
      formData.append("status", newStatus);

      const response = await Put("master/brand/update", formData, true);

      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Status updated successfully.",
        );
      } else {
        setData((prev) =>
          prev.map((b) =>
            b.id === item.id ? { ...b, status: item.status } : b,
          ),
        );
        toasterrormsg(response.data?.message || "Failed to update status.");
      }
    } catch (error) {
      setData((prev) =>
        prev.map((b) =>
          b.id === item.id ? { ...b, status: item.status } : b,
        ),
      );
      toasterrormsg("Something went wrong while updating status.");
    }
  };

  // Delete one brand
  const handleDeleteOne = async (row: Brand) => {
    try {
      const response = await Delete(
        "master/brand/delete",
        { brandId: Number(row.id) },
        false,
      );

      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Brand deleted successfully.",
        );

        setData((prev) => prev.filter((item) => item.id !== row.id));
      } else {
        toasterrormsg(response.data?.message || "Failed to delete brand.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the brand.");
    }
  };

  // Delete multiple brands
  const handleDeleteMany = async (rows: { original: Brand }[]) => {
    try {
      const responses = await Promise.all(
        rows.map((row) =>
          Delete(
            "master/brand/delete",
            { brandId: Number(row.original.id) },
            false,
          ),
        ),
      );

      const failed = responses.some((response) => !response.data?.success);

      if (failed) {
        toasterrormsg("Some brands could not be deleted.");
        fetchAll();
        return;
      }

      const ids = new Set(rows.map((row) => row.original.id));

      setData((prev) => prev.filter((item) => !ids.has(item.id)));

      setRowSelection({});
      toastsuccessmsg("Selected brands deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting brands.");
    }
  };

  // Table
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
      openEditDrawer: (row: Brand) => {
        setEditing(row);
        setDrawerOpen(true);
      },

      toggleStatus: (row: Brand) => handleToggleStatus(row),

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
    <Page title="Brand">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Brand"
          createLabel="Create Brand"
          searchPlaceholder="Search brands..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((value) => !value)}
          onCreate={() => {
            setEditing(emptyBrand());
            setDrawerOpen(true);
          }}
          onExportExcel={() =>
            exportToExcel(filteredData, exportColumns, "brands")
          }
          onExportPdf={() =>
            exportToPdf(filteredData, exportColumns, "Brand List", "brands")
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Brand Name"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                placeholder="Filter by brand name"
              />

              <Listbox
                data={[{ id: "", label: "All" }, ...statusOptions]}
                value={
                  [{ id: "", label: "All" }, ...statusOptions].find(
                    (item) => item.id === filterStatus,
                  ) || { id: "", label: "All" }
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
              ? "Loading brands..."
              : "No brands found. Click Create Brand to add one."
          }
        />
      </div>

      <BrandDrawer
        isOpen={drawerOpen}
        close={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        brand={editing}
        onSave={handleSave}
      />
    </Page>
  );
}