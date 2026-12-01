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

import { CategoryDrawer } from "./categoryDrawer";
import { columns, exportColumns } from "./columns";
import { emptyCategory, mapApiCategoryToCategory, Category } from "./data";

// Read company ID from localStorage
const getCompanyId = (): number | null => {
  try {
    const raw = localStorage.getItem("companyId");
    const id = Number(raw);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
};

export default function CategoryPage() {
  const [data, setData] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);

  const [showFilters, setShowFilters] = useState(false);
  const [filterName, setFilterName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const companyId = getCompanyId();

  // Fetch all categories
  const fetchAll = async () => {
    if (!companyId) {
      toasterrormsg("Company ID not found. Please log in again.");
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const response = await Get("master/category/list", { companyId }, false);

      if (response.data?.success) {
        setData((response.data.data || []).map(mapApiCategoryToCategory));
      } else {
        toasterrormsg(response.data?.message || "Failed to fetch categories.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching category data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Search and filter
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (
        filterName &&
        !item.categoryName.toLowerCase().includes(filterName.toLowerCase())
      ) {
        return false;
      }

      if (filterStatus && item.status !== filterStatus) {
        return false;
      }

      return true;
    });
  }, [data, filterName, filterStatus]);

  // Create or update category
// inside handleSave
const handleSave = async (item: Category) => {
  if (!companyId) {
    toasterrormsg("Company ID not found. Please log in again.");
    return;
  }

  try {
    const payload = {
      categoryName: item.categoryName,
      status: item.status,
      companyId: Number(companyId),
      ...(item.id ? { categoryId: Number(item.id) } : {}),
    };

    if (item.id) {
      // Send JSON (false likely means don't use FormData)
      const response = await Put("master/category/update", payload, false);

      if (response.data?.success) {
        toastsuccessmsg(response.data?.message || "Category updated successfully.");
        setDrawerOpen(false);
        setEditing(null);
        fetchAll();
      } else {
        toasterrormsg(response.data?.message || "Failed to update category.");
      }
    } else {
      // Send JSON
      const response = await Post("master/category/create", payload, false);

      if (response.data?.success) {
        toastsuccessmsg(response.data?.message || "Category created successfully.");
        setDrawerOpen(false);
        setEditing(null);
        fetchAll();
      } else {
        toasterrormsg(response.data?.message || "Failed to create category.");
      }
    }
  } catch (error) {
    toasterrormsg("Something went wrong while saving the category.");
  }
};

// inside handleToggleStatus
const handleToggleStatus = async (item: Category) => {
  const newStatus = item.status === "active" ? "inactive" : "active";

  setData((prev) =>
    prev.map((c) => (c.id === item.id ? { ...c, status: newStatus } : c)),
  );

  try {
    const payload = {
      categoryId: Number(item.id),
      categoryName: item.categoryName,
      status: newStatus,
      companyId: Number(companyId),
    };

    // Send JSON (false)
    const response = await Put("master/category/update", payload, false);

    if (response.data?.success) {
      toastsuccessmsg(response.data?.message || "Status updated successfully.");
    } else {
      setData((prev) =>
        prev.map((c) => (c.id === item.id ? { ...c, status: item.status } : c)),
      );
      toasterrormsg(response.data?.message || "Failed to update status.");
    }
  } catch (error) {
    setData((prev) =>
      prev.map((c) => (c.id === item.id ? { ...c, status: item.status } : c)),
    );
    toasterrormsg("Something went wrong while updating status.");
  }
};


  // Delete one
  const handleDeleteOne = async (row: Category) => {
    try {
      const response = await Delete(
        "master/category/delete",
        { categoryId: Number(row.id), companyId: Number(companyId) },
        false,
      );

      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Category deleted successfully.",
        );

        setData((prev) => prev.filter((item) => item.id !== row.id));
      } else {
        toasterrormsg(response.data?.message || "Failed to delete category.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the category.");
    }
  };

  // Delete many
  const handleDeleteMany = async (rows: { original: Category }[]) => {
    try {
      const responses = await Promise.all(
        rows.map((row) =>
          Delete(
            "master/category/delete",
            {
              categoryId: Number(row.original.id),
              companyId: Number(companyId),
            },
            false,
          ),
        ),
      );

      const failed = responses.some((response) => !response.data?.success);

      if (failed) {
        toasterrormsg("Some categories could not be deleted.");
        fetchAll();
        return;
      }

      const ids = new Set(rows.map((row) => row.original.id));

      setData((prev) => prev.filter((item) => !ids.has(item.id)));

      setRowSelection({});
      toastsuccessmsg("Selected categories deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting categories.");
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
      openEditDrawer: (row: Category) => {
        setEditing(row);
        setDrawerOpen(true);
      },

      toggleStatus: (row: Category) => handleToggleStatus(row),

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
    <Page title="Category">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Category"
          createLabel="Create Category"
          searchPlaceholder="Search categories..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((value) => !value)}
          onCreate={() => {
            setEditing(emptyCategory());
            setDrawerOpen(true);
          }}
          onExportExcel={() =>
            exportToExcel(filteredData, exportColumns, "categories")
          }
          onExportPdf={() =>
            exportToPdf(
              filteredData,
              exportColumns,
              "Category List",
              "categories",
            )
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Category Name"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                placeholder="Filter by category name"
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
              ? "Loading categories..."
              : "No categories found. Click Create Category to add one."
          }
        />
      </div>

      <CategoryDrawer
        isOpen={drawerOpen}
        close={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        category={editing}
        onSave={handleSave}
      />
    </Page>
  );
}
