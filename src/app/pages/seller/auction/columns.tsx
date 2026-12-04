import { ColumnDef } from "@tanstack/react-table";

import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
import { Badge } from "@/components/ui";
import { TextCell } from "@/app/pages/master/shared/tableCells";
import type { ExportColumn } from "@/app/pages/master/shared/export";


import { AUCTION_STATUS_LABELS } from "./auctionData";
import type { Auction, AuctionStatus } from "./auctionData";
import { createRowActions } from "../shared/createRowActions";


const RowActions = createRowActions<Auction>("auction");

const STATUS_COLORS: Record<AuctionStatus, "neutral" | "info" | "success"> = {
  draft: "neutral",
  upcoming: "info",
  live: "success",
};

const formatAmount = (value?: string) =>
  value && value !== "-" ? `Rs ${value}` : "-";

const formatDate = (value?: string) => {
  if (!value) return "-";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value; // fallback if it's not a valid date
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};

const formatDateTime = (value?: string) => {
  if (!value) return "-";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, "0");
  const mins = String(d.getMinutes()).padStart(2, "0");
  return `${day}-${month}-${year} ${hours}:${mins}`;
};

export const columns: ColumnDef<Auction>[] = [
  {
    id: "select",
    header: SelectHeader,
    cell: SelectCell,
    enableSorting: false,
  },
  {
    id: "auctionNo",
    accessorKey: "auctionNo",
    header: "Auction No.",
    cell: TextCell,
  },
  {
    id: "company",
    accessorKey: "company",
    header: "Company",
    cell: TextCell,
  },
  {
    id: "vehicle",
    accessorKey: "vehicle",
    header: "Vehicle",
    cell: TextCell,
  },
  {
    id: "registrationNo",
    accessorKey: "registrationNo",
    header: "Registration No.",
    cell: TextCell,
  },
  {
    id: "startingBid",
    accessorKey: "startingBid",
    header: "Starting Bid",
    cell: (info) => formatAmount(info.getValue<string>()),
  },
  {
    id: "startAt",
    accessorKey: "startAt",
    header: "Auction Start",
    cell: (info) => formatDateTime(info.getValue<string>()),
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
    cell: ({ row }) => (
      <Badge color={STATUS_COLORS[row.original.status]} variant="soft">
        {AUCTION_STATUS_LABELS[row.original.status]}
      </Badge>
    ),
  },
  {
    id: "actions",
    header: "Actions",
    cell: RowActions,
    enableSorting: false,
  },
];

export const exportColumns: ExportColumn<Auction>[] = [
  { key: "auctionNo", header: "Auction No." },
  { key: "company", header: "Company" },
  { key: "vehicle", header: "Vehicle" },
  { key: "registrationNo", header: "Registration No." },
  { key: "year", header: "Year" },
  { key: "fuelType", header: "Fuel Type" },
  {
    key: "startingBid",
    header: "Starting Bid",
    format: (value) => formatAmount(value as string),
  },
  { key: "startAt", header: "Auction Start" },
  {
    key: "createdAt",
    header: "Created On",
    format: (value) => formatDateTime(value as string),
  },
  {
    key: "status",
    header: "Status",
    format: (value) => AUCTION_STATUS_LABELS[value as AuctionStatus],
  },
];
