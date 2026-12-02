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
import { getCompanyId } from "../shared/company";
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

import { YearDrawer } from "./yearDrawer";
import { createColumns, exportColumns } from "./columns";
import { emptyYear, mapApiYearToYear, Year } from "./data";

interface BrandItem {
  id: string;
  label: string;
  status: string;
  categoryId: string;
}

interface ModelItem {
  id: string;
  label: string;
  brandId: string;
  status: string;
}

interface CategoryItem {
  id: string;
  label: string;
  status: string;
}

export default function YearPage() {
  const companyId = getCompanyId();
  const [data, setData] = useState<Year[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [models, setModels] = useState<ModelItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Year | null>(null);

  const [showFilters, setShowFilters] = useState(false);
  const [filterBrand, setFilterBrand] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // Brands, models, years alag-alag fetch (ek fail ho to baaki na rukein)
  const fetchAll = async () => {
    if (!companyId) {
      toasterrormsg("Company ID not found. Please log in again.");
      setLoading(false);
      return;
    }
    setLoading(true);

    try {
      const res = await Get("master/category/list", { companyId }, false);
      if (res.data?.success) {
        setCategories(
          (res.data.data || []).map((item: any) => ({
            id: String(item.categoryId),
            label: item.categoryName,
            status: item.status,
          })),
        );
      }
    } catch (error) {
      setCategories([]);
    }

    try {
      const res = await Get("master/brand/list", { companyId }, false);
      if (res.data?.success) {
        setBrands(
          (res.data.data || []).map((item: any) => ({
            id: String(item.brandId),
            label: item.brandName,
            status: item.status,
            categoryId: item.categoryId != null ? String(item.categoryId) : "",
          })),
        );
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching brands.");
    }

    try {
      const res = await Get("master/model/list", { companyId }, false);
      if (res.data?.success) {
        setModels(
          (res.data.data || []).map((item: any) => ({
            id: String(item.modelId),
            label: item.modelName,
            brandId: String(item.brandId),
            status: item.status,
          })),
        );
      }
    } catch (error) {
      setModels([]);
    }

    try {
      const res = await Get("master/year/list", { companyId }, false);
      if (res.data?.success) {
        setData((res.data.data || []).map(mapApiYearToYear));
      } else {
        toasterrormsg(res.data?.message || "Failed to fetch years.");
      }
    } catch (error) {
      // year backend abhi na bana ho to toast nahi dikha rahe
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, [companyId]);

  const getBrandName = (id: string) =>
    brands.find((item) => item.id === id)?.label || "";
  const getModelName = (id: string) =>
    models.find((item) => item.id === id)?.label || "";

  // Drawer ke liye sirf ACTIVE brands / models.
  // Edit me current brand/model bhi rakhe hain taaki value blank na ho.
  const categoryOptions = useMemo(
    () =>
      categories
        .filter((c) => c.status === "active" || c.id === editing?.categoryId)
        .map(({ id, label }) => ({ id, label })),
    [categories, editing],
  );

  const brandOptions = useMemo(() => {
    const activeCats = new Set(
      categories.filter((c) => c.status === "active").map((c) => c.id),
    );
    return brands
      .filter(
        (b) =>
          (b.status === "active" && activeCats.has(b.categoryId)) ||
          b.id === editing?.brandId,
      )
      .map((b) => ({ id: b.id, label: b.label, categoryId: b.categoryId }));
  }, [brands, categories, editing]);
  const modelOptions = useMemo(
    () =>
      models
        .filter(
          (item) => item.status === "active" || item.id === editing?.modelId,
        )
        .map((item) => ({
          id: item.id,
          label: item.label,
          brandId: item.brandId,
        })),
    [models, editing],
  );

  const columns = useMemo(
    () => createColumns(getBrandName, getModelName),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [brands, models],
  );

  // Filter
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (filterBrand && item.brandId !== filterBrand) return false;
      if (filterYear && !item.year.includes(filterYear)) return false;
      if (filterStatus && item.status !== filterStatus) return false;
      return true;
    });
  }, [data, filterBrand, filterYear, filterStatus]);

  const exportRows = filteredData.map((row) => ({
    ...row,
    brandName: getBrandName(row.brandId),
    modelName: getModelName(row.modelId),
  }));

  // Create or update year
  const handleSave = async (item: Year) => {
    const payload = {
      brandId: Number(item.brandId),
      modelId: Number(item.modelId),
      year: Number(item.year),
      companyId,
      categoryId: Number(item.categoryId),
      status: item.status,
    };

    try {
      if (item.id) {
        const response = await Put(
          "master/year/update",
          { yearId: Number(item.id), ...payload },
          false,
        );

        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Year updated successfully.",
          );
          setDrawerOpen(false);
          setEditing(null);
          fetchAll();
        } else {
          toasterrormsg(response.data?.message || "Failed to update year.");
        }
      } else {
        const response = await Post("master/year/create", payload, false);

        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Year created successfully.",
          );
          setDrawerOpen(false);
          setEditing(null);
          fetchAll();
        } else {
          toasterrormsg(response.data?.message || "Failed to create year.");
        }
      }
    } catch (error) {
      toasterrormsg("Something went wrong while saving the year.");
    }
  };

  // Toggle status from table (optimistic update, revert on failure)
  const handleToggleStatus = async (item: Year) => {
    const newStatus = item.status === "active" ? "inactive" : "active";

    const setStatus = (status: Year["status"]) =>
      setData((prev) =>
        prev.map((y) => (y.id === item.id ? { ...y, status } : y)),
      );

    setStatus(newStatus);

    try {
      const response = await Put(
        "master/year/update",
        {
          yearId: Number(item.id),
          companyId,
          categoryId: Number(item.categoryId),
          brandId: Number(item.brandId),
          modelId: Number(item.modelId),
          year: Number(item.year),
          status: newStatus,
        },
        false,
      );

      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Status updated successfully.",
        );
      } else {
        setStatus(item.status);
        toasterrormsg(response.data?.message || "Failed to update status.");
      }
    } catch (error) {
      setStatus(item.status);
      toasterrormsg("Something went wrong while updating status.");
    }
  };

  // Delete one year
  const handleDeleteOne = async (row: Year) => {
    try {
      const response = await Delete(
        "master/year/delete",
        { yearId: Number(row.id), companyId },
        false,
      );

      if (response.data?.success) {
        toastsuccessmsg(response.data?.message || "Year deleted successfully.");
        setData((prev) => prev.filter((item) => item.id !== row.id));
      } else {
        toasterrormsg(response.data?.message || "Failed to delete year.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the year.");
    }
  };

  // Delete multiple years
  const handleDeleteMany = async (rows: { original: Year }[]) => {
    try {
      const responses = await Promise.all(
        rows.map((row) =>
          Delete(
            "master/year/delete",
            { yearId: Number(row.original.id), companyId },
            false,
          ),
        ),
      );

      if (responses.some((response) => !response.data?.success)) {
        toasterrormsg("Some years could not be deleted.");
        fetchAll();
        return;
      }

      const ids = new Set(rows.map((row) => row.original.id));
      setData((prev) => prev.filter((item) => !ids.has(item.id)));
      setRowSelection({});
      toastsuccessmsg("Selected years deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting years.");
    }
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      openEditDrawer: (row: Year) => {
        setEditing(row);
        setDrawerOpen(true);
      },
      toggleStatus: (row: Year) => handleToggleStatus(row),
      deleteRow: (row) => handleDeleteOne(row.original),
      deleteRows: (rows) => handleDeleteMany(rows),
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

  const brandFilterData = [
    { id: "", label: "All" },
    ...brands.map((item) => ({ id: item.id, label: item.label })),
  ];
  const statusFilterData = [{ id: "", label: "All" }, ...statusOptions];

  return (
    <Page title="Year">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Year"
          createLabel="Create Year"
          searchPlaceholder="Search years..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => {
            setEditing(emptyYear());
            setDrawerOpen(true);
          }}
          onExportExcel={() =>
            exportToExcel(exportRows, exportColumns, "years")
          }
          onExportPdf={() =>
            exportToPdf(exportRows, exportColumns, "Year List", "years")
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Listbox
                data={brandFilterData}
                value={
                  brandFilterData.find((item) => item.id === filterBrand) ||
                  brandFilterData[0]
                }
                onChange={(item) => setFilterBrand(item.id)}
                label="Brand"
                placeholder="All brands"
                displayField="label"
              />

              <Input
                label="Year"
                value={filterYear}
                onChange={(e) => setFilterYear(e.target.value)}
                placeholder="Filter by year"
              />

              <Listbox
                data={statusFilterData}
                value={
                  statusFilterData.find((item) => item.id === filterStatus) ||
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
              ? "Loading years..."
              : "No years found. Click Create Year to add one."
          }
        />
      </div>

      <YearDrawer
        isOpen={drawerOpen}
        close={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        year={editing}
        categories={categoryOptions}
        brands={brandOptions}
        models={modelOptions}
        onSave={handleSave}
      />
    </Page>
  );
}
