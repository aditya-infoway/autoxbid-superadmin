import { ColumnDef } from "@tanstack/react-table";

import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
import { Badge } from "@/components/ui";
import { TextCell } from "@/app/pages/master/shared/tableCells";
import type { ExportColumn } from "@/app/pages/master/shared/export";

import { createDeleteActions } from "../tableParts";
import { AUCTION_STATUS_LABELS } from "./auctionData";
import type { Auction, AuctionStatus } from "./auctionData";

const RowActions = createDeleteActions<Auction>("auction");

const STATUS_COLORS: Record<AuctionStatus, "neutral" | "info" | "success"> = {
  draft: "neutral",
  upcoming: "info",
  live: "success",
};

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString() : "-";

const formatAmount = (value?: string) =>
  value && value !== "-" ? `Rs ${value}` : "-";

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
    cell: (info) => info.getValue<string>() || "-",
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
    format: (value) => formatDate(value as string),
  },
  {
    key: "status",
    header: "Status",
    format: (value) => AUCTION_STATUS_LABELS[value as AuctionStatus],
  },
];
