import { ColumnDef } from "@tanstack/react-table";

import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";

import { createRowActions } from "./shared/createRowActions";
import { TextCell } from "./shared/tableCells";
import { Badge } from "@/components/ui";
import { Seller } from "./data";

const RowActions = createRowActions<Seller>("seller");

export function createColumns(): ColumnDef<Seller>[] {
  return [
    {
      id: "select",
      header: SelectHeader,
      cell: SelectCell,
      enableSorting: false,
    },
    {
      id: "sellerCode",
      accessorKey: "sellerCode",
      header: "Company Code",
      cell: ({ row }) => (
        <span className="font-medium">{row.original.sellerCode}</span>
      ),
    },
    {
      id: "companyName",
      accessorKey: "companyName",
      header: "Company Name",
      cell: TextCell,
    },
    {
      id: "companyType",
      accessorKey: "companyType",
      header: "Company Type",
      cell: ({ row }) => (
        <Badge color="primary" variant="soft">
          {row.original.companyType}
        </Badge>
      ),
    },
    {
      id: "contactName",
      accessorKey: "contactName",
      header: "Contact Person",
      cell: TextCell,
    },
    {
      id: "contactMobile",
      accessorKey: "contactMobile",
      header: "Mobile No.",
      cell: TextCell,
    },
    {
      id: "city",
      accessorKey: "city",
      header: "City",
      cell: TextCell,
    },
    {
      id: "status",
      accessorKey: "status",
      header: "Status",
      cell: ({ row, table }) => {
        const isActive = row.original.status === "active";
        const meta = table.options.meta as
          | { toggleStatus?: (seller: Seller) => void }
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
}

export const exportColumns = [
  { key: "sellerCode" as const, header: "Company Code" },
  { key: "companyName" as const, header: "Company Name" },
  { key: "companyType" as const, header: "Company Type" },
  { key: "contactName" as const, header: "Contact Person" },
  { key: "contactMobile" as const, header: "Mobile No." },
  { key: "city" as const, header: "City" },
  {
    key: "status" as const,
    header: "Status",
    format: (value: unknown) => (value === "active" ? "Active" : "Inactive"),
  },
];
