import { ColumnDef } from "@tanstack/react-table";

import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";

import { createRowActions } from "../shared/createRowActions";
import { TextCell } from "../shared/tableCells";
import { Variant } from "./data";

const RowActions = createRowActions<Variant>("variant");

export function createColumns(
  getBrandName: (id: string) => string,
  getModelName: (id: string) => string,
  getYearLabel: (id: string) => string,
): ColumnDef<Variant>[] {
  return [
    {
      id: "select",
      header: SelectHeader,
      cell: SelectCell,
      enableSorting: false,
    },
    {
      id: "logo",
      accessorKey: "logo",
      header: "Image",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex size-12 items-center justify-center overflow-hidden rounded-md border">
          {row.original.logo ? (
            <img
              src={row.original.logo}
              alt={row.original.variantName}
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="text-xs text-gray-400">No Image</span>
          )}
        </div>
      ),
    },
    {
      id: "brandId",
      accessorFn: (row) => getBrandName(row.brandId),
      header: "Brand",
      cell: TextCell,
    },
    {
      id: "modelId",
      accessorFn: (row) => getModelName(row.modelId),
      header: "Model",
      cell: TextCell,
    },
    {
      id: "yearId",
      accessorFn: (row) => getYearLabel(row.yearId),
      header: "Year",
      cell: TextCell,
    },
    {
      id: "variantName",
      accessorKey: "variantName",
      header: "Variant Name",
      cell: TextCell,
    },
    {
      id: "status",
      accessorKey: "status",
      header: "Status",
      cell: ({ row, table }) => {
        const isActive = row.original.status === "active";
        const meta = table.options.meta as
          | { toggleStatus?: (variant: Variant) => void }
          | undefined;

        return (
          <div className="flex items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() => meta?.toggleStatus?.(row.original)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                isActive
                  ? "bg-primary-600 dark:bg-primary-500"
                  : "dark:bg-dark-400 bg-gray-400"
              }`}
            >
              <span
                className={`inline-block size-4.5 transform rounded-full bg-white transition-transform ${
                  isActive ? "translate-x-6" : "translate-x-0.5"
                }`}
              />
            </button>

            {/* <span
              className={`text-xs font-medium ${
                isActive
                  ? "text-primary-600 dark:text-primary-400"
                  : "text-gray-500"
              }`}
            >
              {isActive ? "Active" : "Inactive"}
            </span> */}
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: RowActions,
      enableSorting: false,
    },
  ];
}

export const exportColumns = [
  { key: "brandName" as const, header: "Brand" },
  { key: "modelName" as const, header: "Model" },
  { key: "yearLabel" as const, header: "Year" },
  { key: "variantName" as const, header: "Variant Name" },
  {
    key: "status" as const,
    header: "Status",
    format: (value: unknown) => (value === "active" ? "Active" : "Inactive"),
  },
];