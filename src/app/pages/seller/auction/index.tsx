import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  RowSelectionState,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { Fragment, useEffect, useRef, useState, useMemo } from "react";
import { useNavigate } from "react-router";

import { Page } from "@/components/shared/Page";
import { Input } from "@/components/ui";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import {
  Get,
  Post,
  GetBlob,
  Delete,
  toastsuccessmsg,
  toasterrormsg,
} from "@/ApiHelper";
import { getCompanyId } from "@/app/pages/master/shared/company";

import { exportToExcel, exportToPdf } from "@/app/pages/master/shared/export";
import { MasterTable } from "@/app/pages/master/shared/MasterTable";
import { MasterToolbar } from "../shared/MasterToolbar";

import { columns, exportColumns } from "./columns";
import { mapApiAuctionToAuction } from "./auctionData";
import type { Auction } from "./auctionData";
import {
  ImportExcelModal,
  type ImportResult,
} from "../shared/ImportExcelModal";
import { toXlsxFile } from "../shared/toXlsxFile";

const statusFilterOptions = [
  { id: "", label: "All" },
  { id: "draft", label: "Draft" },
  { id: "upcoming", label: "Upcoming" },
  { id: "live", label: "Live" },
];

const downloadBase64Xlsx = (base64: string, fileName: string) => {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const blob = new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  window.URL.revokeObjectURL(url);
};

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

  const [showImport, setShowImport] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);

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

  const handleDownloadTemplate = async () => {
    try {
      const res = await GetBlob("master/auction/import-template");

      if (res.data.type?.includes("json")) {
        const msg = JSON.parse(await res.data.text())?.message;
        toasterrormsg(msg || "Could not download the template.");
        return;
      }

      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = "auction-import-template.xlsx";
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toasterrormsg("Could not download the template.");
    }
  };

  const handleImport = async (file: File) => {
    setImporting(true);
    setImportResult(null);
    try {
      const formData = new FormData();
      formData.append("file", await toXlsxFile(file));

      const res = await Post("master/auction/import", formData, true);

      const { errorFile, errorFileName, ...summary } = res.data?.data ?? {};
      if (summary.errors) setImportResult(summary as ImportResult);
      if (errorFile)
        downloadBase64Xlsx(
          errorFile,
          errorFileName || "auction-import-errors.xlsx",
        );

      if (res.data?.success) {
        toastsuccessmsg(res.data.message || "Auctions imported successfully.");
        setShowImport(false);
        setImportResult(null);
        fetchAuctions();
      } else {
        toasterrormsg(res.data?.message || "Import failed.");
      }
    } catch (err: any) {
      toasterrormsg(
        err?.response?.data?.message ||
          "Something went wrong while importing auctions.",
      );
    } finally {
      setImporting(false);
    }
  };

  useEffect(() => {
    if (!open) {
      setFile(null);
      setError("");
    }
  }, [open]);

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
      openEditDrawer: (row: Auction) =>
        navigate(`/seller/auction/create?auctionId=${row.id}`),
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
          // onImportExcel={() => fileInputRef.current?.click()}
          onImportExcel={() => {
            setImportResult(null);
            setShowImport(true);
          }}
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

        <ImportExcelModal
          open={showImport}
          title="Import Auctions"
          onClose={() => setShowImport(false)}
          onDownloadTemplate={handleDownloadTemplate}
          onImport={handleImport}
          loading={importing}
          result={importResult}
        />
      </div>
    </Page>
  );
}
