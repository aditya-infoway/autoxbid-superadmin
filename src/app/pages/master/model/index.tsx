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
import { getCompanyId } from "../shared/company";
import { exportToExcel, exportToPdf } from "../shared/export";
import { MasterTable } from "../shared/MasterTable";
import { MasterToolbar } from "../shared/MasterToolbar";
import { statusOptions } from "../shared/constants";

import { ModelDrawer } from "./ModelDrawer";
import { createColumns, exportColumns } from "./columns";
import { emptyModel, mapApiModelToModel, Model } from "./data";

interface BrandItem {
  id: string;
  label: string;
  status: string;
  categoryId: string;
}

interface CategoryItem {
  id: string;
  label: string;
  status: string;
}

export default function ModelPage() {
  const companyId = getCompanyId();
  const [data, setData] = useState<Model[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Model | null>(null);

  const [showFilters, setShowFilters] = useState(false);
  const [filterBrand, setFilterBrand] = useState("");
  const [filterName, setFilterName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [categories, setCategories] = useState<CategoryItem[]>([]);

  // Fetch brands + models
  const fetchAll = async () => {
    if (!companyId) {
      toasterrormsg("Company ID not found. Please log in again.");
      setLoading(false);
      return;
    }
    setLoading(true);

    try {
      const catRes = await Get("master/category/list", { companyId }, false);
      if (catRes.data?.success) {
        setCategories(
          (catRes.data.data || []).map((c: any) => ({
            id: String(c.categoryId),
            label: c.categoryName,
            status: c.status,
          })),
        );
      }
    } catch (error) {
      setCategories([]);
    }

    // Brands alag fetch (model API fail ho to bhi brands aaye)
    try {
      const brandRes = await Get("master/brand/list", { companyId }, false);

      if (brandRes.data?.success) {
        setBrands(
          (brandRes.data.data || []).map((item: any) => ({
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

    // Models
    try {
      const modelRes = await Get("master/model/list", { companyId }, false);

      if (modelRes.data?.success) {
        setData((modelRes.data.data || []).map(mapApiModelToModel));
      } else {
        toasterrormsg(modelRes.data?.message || "Failed to fetch models.");
      }
    } catch (error) {
      // model backend abhi nahi bana, isliye toast nahi dikha rahe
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

  // Drawer combobox: sirf ACTIVE brands.
  // Edit me us model ka current brand bhi rakha hai taaki value blank na ho jaye.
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

  const columns = useMemo(
    () => createColumns(getBrandName),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [brands],
  );

  // Filter
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (filterBrand && item.brandId !== filterBrand) return false;

      if (
        filterName &&
        !item.modelName.toLowerCase().includes(filterName.toLowerCase())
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
  }));

  // Create or update model
  const handleSave = async (item: Model) => {
    try {
      const formData = new FormData();

      formData.append("companyId", String(companyId));
      formData.append("categoryId", item.categoryId);
      formData.append("brandId", item.brandId);
      formData.append("modelName", item.modelName);
      formData.append("status", item.status);

      if (item.logoFile) {
        formData.append("logo", item.logoFile);
      }

      if (item.id) {
        formData.append("modelId", String(item.id));

        const response = await Put("master/model/update", formData, true);

        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Model updated successfully.",
          );
          setDrawerOpen(false);
          setEditing(null);
          fetchAll();
        } else {
          toasterrormsg(response.data?.message || "Failed to update model.");
        }
      } else {
        const response = await Post("master/model/create", formData, true);

        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Model created successfully.",
          );
          setDrawerOpen(false);
          setEditing(null);
          fetchAll();
        } else {
          toasterrormsg(response.data?.message || "Failed to create model.");
        }
      }
    } catch (error) {
      toasterrormsg("Something went wrong while saving the model.");
    }
  };

  // Toggle status from table (optimistic update, revert on failure)
  const handleToggleStatus = async (item: Model) => {
    const newStatus = item.status === "active" ? "inactive" : "active";

    const setStatus = (status: Model["status"]) =>
      setData((prev) =>
        prev.map((m) => (m.id === item.id ? { ...m, status } : m)),
      );

    setStatus(newStatus);

    try {
      const formData = new FormData();
      formData.append("companyId", String(companyId));
      formData.append("categoryId", item.categoryId);
      formData.append("modelId", String(item.id));
      formData.append("brandId", item.brandId);
      formData.append("modelName", item.modelName);
      formData.append("status", newStatus);

      const response = await Put("master/model/update", formData, true);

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

  // Delete one model
  const handleDeleteOne = async (row: Model) => {
    try {
      const response = await Delete(
        "master/model/delete",
        { modelId: Number(row.id), companyId: String(companyId) },
        false,
      );

      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Model deleted successfully.",
        );
        setData((prev) => prev.filter((item) => item.id !== row.id));
      } else {
        toasterrormsg(response.data?.message || "Failed to delete model.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the model.");
    }
  };

  // Delete multiple models
  const handleDeleteMany = async (rows: { original: Model }[]) => {
    try {
      const responses = await Promise.all(
        rows.map((row) =>
          Delete(
            "master/model/delete",
            { modelId: Number(row.original.id), companyId },
            false,
          ),
        ),
      );

      if (responses.some((response) => !response.data?.success)) {
        toasterrormsg("Some models could not be deleted.");
        fetchAll();
        return;
      }

      const ids = new Set(rows.map((row) => row.original.id));
      setData((prev) => prev.filter((item) => !ids.has(item.id)));
      setRowSelection({});
      toastsuccessmsg("Selected models deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting models.");
    }
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      openEditDrawer: (row: Model) => {
        setEditing(row);
        setDrawerOpen(true);
      },
      toggleStatus: (row: Model) => handleToggleStatus(row),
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
    <Page title="Model">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Model"
          createLabel="Create Model"
          searchPlaceholder="Search models..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => {
            setEditing(emptyModel());
            setDrawerOpen(true);
          }}
          onExportExcel={() =>
            exportToExcel(exportRows, exportColumns, "models")
          }
          onExportPdf={() =>
            exportToPdf(exportRows, exportColumns, "Model List", "models")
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
                label="Model Name"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                placeholder="Filter by model name"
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
              ? "Loading models..."
              : "No models found. Click Create Model to add one."
          }
        />
      </div>

      <ModelDrawer
        isOpen={drawerOpen}
        close={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        model={editing}
        categories={categoryOptions}
        brands={brandOptions}
        onSave={handleSave}
      />
    </Page>
  );
}
