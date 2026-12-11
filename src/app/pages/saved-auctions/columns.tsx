// columns.tsx
import { ColumnDef } from "@tanstack/react-table";
import { Badge, Button } from "@/components/ui";
import { TextCell } from "../seller/shared/tableCells";
import type { SavedAuction } from "./data";
import { Eye } from "lucide-react";
import { Link } from "react-router";

const fmt = (d: string) =>
  d
    ? new Date(d).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Kolkata",
      })
    : "-";

export const columns: ColumnDef<SavedAuction>[] = [
  {
    id: "buyerName",
    accessorKey: "buyerName",
    header: "Buyer",
    cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="text-brand-950 font-semibold">
          {row.original.buyerName}
        </span>
        <span className="text-xs text-slate-500">{row.original.email}</span>
      </div>
    ),
  },
  { id: "mobile", accessorKey: "mobile", header: "Mobile No.", cell: TextCell },
  {
    id: "auctions",
    header: "Saved Auctions",
    cell: ({ row }) => {
      const firstItem = row.original.items[0];
      const remaining = row.original.totalSaves - 1;

      return (
        <div className="flex flex-col">
          <span className="text-sm font-semibold">{firstItem?.vehicle}</span>
          {remaining > 0 && (
            <span className="text-brand-600 text-xs font-medium">
              +{remaining} more auction{remaining > 1 ? "s" : ""}
            </span>
          )}
        </div>
      );
    },
  },
  {
    id: "totalSaves",
    accessorKey: "totalSaves",
    header: "Total Saves",
    cell: ({ row }) => (
      <Badge color="primary" variant="soft">
        {row.original.totalSaves}
      </Badge>
    ),
  },
  {
    id: "lastSavedOn",
    accessorKey: "lastSavedOn",
    header: "Last Saved On",
    cell: ({ row }) => <span>{fmt(row.original.lastSavedOn)}</span>,
  },
  {
    id: "actions",
    header: "Action",
    cell: ({ row }) => (
      <Link to={`/saved-auctions/${encodeURIComponent(row.original.email)}`}>
        <Button
          variant="soft"
          className="flex h-8 items-center gap-1 px-3 text-xs"
        >
          <Eye className="h-4 w-4" /> View
        </Button>
      </Link>
    ),
  },
];

export const exportColumns = [
  { key: "buyerName" as const, header: "Buyer" },
  { key: "email" as const, header: "Email" },
  { key: "mobile" as const, header: "Mobile No." },
  { key: "totalSaves" as const, header: "Total Saves" },
  {
    key: "lastSavedOn" as const,
    header: "Last Saved On",
    format: (v: unknown) => fmt(String(v ?? "")),
  },
];
