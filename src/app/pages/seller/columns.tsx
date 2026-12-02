import { ColumnDef } from "@tanstack/react-table";

import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
import { TextCell } from "@/app/pages/master/shared/tableCells";
import type { ExportColumn } from "@/app/pages/master/shared/export";

import { createDeleteActions, StatusToggle } from "./tableParts";
import type { Seller } from "./sellerStore";

const RowActions = createDeleteActions<Seller>("seller");

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString() : "—";

export const columns: ColumnDef<Seller>[] = [
  {
    id: "select",
    header: SelectHeader,
    cell: SelectCell,
    enableSorting: false,
  },
  {
    id: "companyName",
    accessorKey: "companyName",
    header: "Company Name",
    cell: TextCell,
  },
  {
    id: "companyCode",
    accessorKey: "companyCode",
    header: "Company Code",
    cell: TextCell,
  },
  {
    id: "companyType",
    accessorKey: "companyType",
    header: "Company Type",
    cell: TextCell,
  },
  {
    id: "contactPersonName",
    accessorKey: "contactPersonName",
    header: "Contact Person",
    cell: TextCell,
  },
  {
    id: "createdAt",
    accessorKey: "createdAt",
    header: "Created On",
    cell: (info) => formatDate(info.getValue<string>()),
  },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    cell: ({ row, table }) => {
      const meta = table.options.meta as
        | { toggleStatus?: (seller: Seller) => void }
        | undefined;

      return (
        <StatusToggle
          active={row.original.status === "active"}
          onToggle={() => meta?.toggleStatus?.(row.original)}
        />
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

export const exportColumns: ExportColumn<Seller>[] = [
  { key: "companyName", header: "Company Name" },
  { key: "companyCode", header: "Company Code" },
  { key: "companyType", header: "Company Type" },
  { key: "contactPersonName", header: "Contact Person" },
  { key: "mobileNo", header: "Mobile No." },
  { key: "city", header: "City" },
  {
    key: "createdAt",
    header: "Created On",
    format: (value) => formatDate(value as string),
  },
  {
    key: "status",
    header: "Status",
    format: (value) => (value === "active" ? "Active" : "Inactive"),
  },
];
