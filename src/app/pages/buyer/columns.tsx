import { ColumnDef } from "@tanstack/react-table";

import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";

import { TextCell } from "../seller/shared/tableCells";
import { Badge } from "@/components/ui";
import { Buyer } from "./data"; // Ensure you have Buyer type in data.ts
import { CheckCircle, XCircle } from "lucide-react";

// 1. We pass the approve/reject handlers into the createColumns function
export function createColumns(
  onApprove: (id: string) => void,
  onReject: (id: string) => void,
): ColumnDef<Buyer>[] {

  return [
    {
      id: "select",
      header: SelectHeader,
      cell: SelectCell,
      enableSorting: false,
    },
    {
      id: "fullName",
      accessorKey: "fullName",
      header: "Buyer Name",
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="text-brand-950 font-semibold">
            {row.original.fullName}
          </span>
          <span className="text-xs text-slate-500">{row.original.email}</span>
        </div>
      ),
    },
    {
      id: "mobile",
      accessorKey: "mobile",
      header: "Mobile No.",
      cell: TextCell,
    },
    {
      id: "buyerType",
      accessorKey: "buyerType",
      header: "Type",
      cell: ({ row }) => (
        <Badge color="primary" variant="soft">
          {row.original.buyerType}
        </Badge>
      ),
    },
    {
      id: "status",
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.status;

        // Map your backend statuses to UI colors and labels
        if (status === "active") {
          return (
            <Badge color="success" variant="soft">
              Approved
            </Badge>
          );
        }
        if (status === "pending") {
          return (
            <Badge color="warning" variant="soft">
              Pending
            </Badge>
          );
        }
        return (
          <Badge color="error" variant="soft">
            Rejected
          </Badge>
        );
      },
    },
    {
      id: "approveReject",
      header: "Approval",
      cell: ({ row }) => {
        const buyer = row.original;
        const isApproved = buyer.status === "active";
        const isRejected = buyer.status === "blocked";

        return (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onApprove(buyer.id)}
              disabled={isApproved}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-bold transition-all cursor-pointer ${
                !isApproved
                  ? "border-green-200 bg-green-50 text-green-700 hover:bg-green-100"
                  : "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
              }`}
            >
              <CheckCircle className="h-3 w-3" />
              Approve
            </button>

            <button
              onClick={() => onReject(buyer.id)}
              disabled={isRejected}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-bold transition-all cursor-pointer ${
                !isRejected
                  ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                  : "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
              }`}
            >
              <XCircle className="h-3 w-3" />
              Reject
            </button>
          </div>
        );
      },
      enableSorting: false,
    },
  ];
}

export const exportColumns = [
  { key: "fullName" as const, header: "Buyer Name" },
  { key: "email" as const, header: "Email" },
  { key: "mobile" as const, header: "Mobile No." },
  { key: "buyerType" as const, header: "Type" },
  {
    key: "status" as const,
    header: "Status",
    format: (value: unknown) => {
      if (value === "active") return "Approved";
      if (value === "pending") return "Pending";
      return "Rejected";
    },
  },
];
