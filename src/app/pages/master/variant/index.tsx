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

import { VariantDrawer } from "./VariantDrawer";
import { createColumns, exportColumns } from "./columns";
import { emptyVariant, mapApiVariantToVariant, Variant } from "./data";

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

interface YearItem {
  id: string;
  label: string;
  modelId: string;
  status: string;
}

interface CategoryItem {
  id: string;
  label: string;
  status: string;
}

export default function VariantPage() {
  const companyId = getCompanyId();
  const [data, setData] = useState<Variant[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [models, setModels] = useState<ModelItem[]>([]);
  const [years, setYears] = useState<YearItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Variant | null>(null);

  const [showFilters, setShowFilters] = useState(false);
  const [filterBrand, setFilterBrand] = useState("");
  const [filterName, setFilterName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [categories, setCategories] = useState<CategoryItem[]>([]);

  // Sab alag-alag fetch (ek fail ho to baaki na rukein)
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
            categoryId: String(item.categoryId),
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
        setYears(
          (res.data.data || []).map((item: any) => ({
            id: String(item.yearId),
            label: String(item.year),
            modelId: String(item.modelId),
            status: item.status,
          })),
        );
      }
    } catch (error) {
      setYears([]);
    }

    try {
      const res = await Get("master/variant/list", { companyId }, false);
      if (res.data?.success) {
        setData((res.data.data || []).map(mapApiVariantToVariant));
      } else {
        toasterrormsg(res.data?.message || "Failed to fetch variants.");
      }
    } catch (error) {
      // variant backend abhi na bana ho to toast nahi dikha rahe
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
  const getYearLabel = (id: string) =>
    years.find((item) => item.id === id)?.label || "";

  // Drawer ke liye sirf ACTIVE brand / model / year.
  // Edit me current value bhi rakhi hai taaki field blank na ho.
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

  const yearOptions = useMemo(
    () =>
      years
        .filter(
          (item) => item.status === "active" || item.id === editing?.yearId,
        )
        .map((item) => ({
          id: item.id,
          label: item.label,
          modelId: item.modelId,
        })),
    [years, editing],
  );

  const columns = useMemo(
    () => createColumns(getBrandName, getModelName, getYearLabel),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [brands, models, years],
  );

  // Filter
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (filterBrand && item.brandId !== filterBrand) return false;

      if (
        filterName &&
        !item.variantName.toLowerCase().includes(filterName.toLowerCase())
      ) {
        return false;
      }

      if (filterStatus && item.status !== filterStatus) return false;

      return true;
    });
  }, [data, filterBrand, filterName, filterStatus]);

  const exportRows = filteredData.map((row) => ({
    ...row,
    brandName: getBrandName(row.brandId),
    modelName: getModelName(row.modelId),
    yearLabel: getYearLabel(row.yearId),
  }));

  // Create or update variant (image ki wajah se FormData)
  const handleSave = async (item: Variant) => {
    try {
      const formData = new FormData();

      formData.append("companyId", String(companyId));
      formData.append("categoryId", item.categoryId);
      formData.append("brandId", item.brandId);
      formData.append("modelId", item.modelId);
      formData.append("yearId", item.yearId);
      formData.append("variantName", item.variantName);
      formData.append("status", item.status);

      if (item.logoFile) {
        formData.append("logo", item.logoFile);
      }

      if (item.id) {
        formData.append("variantId", String(item.id));

        const response = await Put("master/variant/update", formData, true);

        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Variant updated successfully.",
          );
          setDrawerOpen(false);
          setEditing(null);
          fetchAll();
        } else {
          toasterrormsg(response.data?.message || "Failed to update variant.");
        }
      } else {
        const response = await Post("master/variant/create", formData, true);

        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Variant created successfully.",
          );
          setDrawerOpen(false);
          setEditing(null);
          fetchAll();
        } else {
          toasterrormsg(response.data?.message || "Failed to create variant.");
        }
      }
    } catch (error) {
      toasterrormsg("Something went wrong while saving the variant.");
    }
  };

  // Toggle status from table (optimistic update, revert on failure)
  const handleToggleStatus = async (item: Variant) => {
    const newStatus = item.status === "active" ? "inactive" : "active";

    const setStatus = (status: Variant["status"]) =>
      setData((prev) =>
        prev.map((v) => (v.id === item.id ? { ...v, status } : v)),
      );

    setStatus(newStatus);

    try {
      const formData = new FormData();
      formData.append("variantId", String(item.id));
      formData.append("companyId", String(companyId));
      formData.append("categoryId", item.categoryId);
      formData.append("brandId", item.brandId);
      formData.append("modelId", item.modelId);
      formData.append("yearId", item.yearId);
      formData.append("variantName", item.variantName);
      formData.append("status", newStatus);

      const response = await Put("master/variant/update", formData, true);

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

  // Delete one variant
  const handleDeleteOne = async (row: Variant) => {
    try {
      const response = await Delete(
        "master/variant/delete",
        { variantId: Number(row.id), companyId },
        false,
      );

      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Variant deleted successfully.",
        );
        setData((prev) => prev.filter((item) => item.id !== row.id));
      } else {
        toasterrormsg(response.data?.message || "Failed to delete variant.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the variant.");
    }
  };

  // Delete multiple variants
  const handleDeleteMany = async (rows: { original: Variant }[]) => {
    try {
      const responses = await Promise.all(
        rows.map((row) =>
          Delete(
            "master/variant/delete",
            { variantId: Number(row.original.id), companyId },
            false,
          ),
        ),
      );

      if (responses.some((response) => !response.data?.success)) {
        toasterrormsg("Some variants could not be deleted.");
        fetchAll();
        return;
      }

      const ids = new Set(rows.map((row) => row.original.id));
      setData((prev) => prev.filter((item) => !ids.has(item.id)));
      setRowSelection({});
      toastsuccessmsg("Selected variants deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting variants.");
    }
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      openEditDrawer: (row: Variant) => {
        setEditing(row);
        setDrawerOpen(true);
      },
      toggleStatus: (row: Variant) => handleToggleStatus(row),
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
    <Page title="Variant">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Variant"
          createLabel="Create Variant"
          searchPlaceholder="Search variants..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => {
            setEditing(emptyVariant());
            setDrawerOpen(true);
          }}
          onExportExcel={() =>
            exportToExcel(exportRows, exportColumns, "variants")
          }
          onExportPdf={() =>
            exportToPdf(exportRows, exportColumns, "Variant List", "variants")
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
                label="Variant Name"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                placeholder="Filter by variant name"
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
              ? "Loading variants..."
              : "No variants found. Click Create Variant to add one."
          }
        />
      </div>

      <VariantDrawer
        isOpen={drawerOpen}
        close={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        variant={editing}
        categories={categoryOptions}
        brands={brandOptions}
        models={modelOptions}
        years={yearOptions}
        onSave={handleSave}
      />
    </Page>
  );
}
