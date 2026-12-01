import { ColumnDef } from "@tanstack/react-table";

import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";

import { createRowActions } from "../shared/createRowActions";
import { TextCell } from "../shared/tableCells";
import { ExportColumn } from "../shared/export";
import { Category } from "./data";

const RowActions = createRowActions<Category>("category");

export const columns: ColumnDef<Category>[] = [
  {
    id: "select",
    header: SelectHeader,
    cell: SelectCell,
    enableSorting: false,
  },
  {
    id: "categoryName",
    accessorKey: "categoryName",
    header: "Category Name",
    cell: TextCell,
  },
  {
    id: "createdAt",
    accessorKey: "createdAt",
    header: "Created On",
    cell: (info) => {
      const value = info.getValue<string>();
      return value ? new Date(value).toLocaleDateString() : "—";
    },
  },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    cell: ({ row, table }) => {
      const isActive = row.original.status === "active";
      const meta = table.options.meta as
        | { toggleStatus?: (category: Category) => void }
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

export const exportColumns: ExportColumn<Category>[] = [
  { key: "categoryName", header: "Category Name" },
  {
    key: "createdAt",
    header: "Created On",
    format: (value) =>
      value ? new Date(value as string).toLocaleDateString() : "",
  },
  {
    key: "status",
    header: "Status",
    format: (value) => (value === "active" ? "Active" : "Inactive"),
  },
];