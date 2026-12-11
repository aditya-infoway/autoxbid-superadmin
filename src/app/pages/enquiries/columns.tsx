import { ColumnDef } from "@tanstack/react-table";
import { CheckCircle, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui";
import type { Enquiry } from "./data";

const fmt = (d: string) =>
  d
    ? new Date(d).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Kolkata",
      })
    : "-";

export function createColumns(
  onResolve: (id: string) => void,
  onDelete: (id: string) => void,
): ColumnDef<Enquiry>[] {
  return [
    {
      id: "name",
      accessorKey: "name",
      header: "From",
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="text-brand-950 font-semibold">
            {row.original.name}
          </span>
          <span className="text-xs text-slate-500">{row.original.email}</span>
        </div>
      ),
    },
    { id: "topic", accessorKey: "topic", header: "Topic" },
    {
      id: "message",
      accessorKey: "message",
      header: "Message",
      cell: ({ row }) => (
        <p
          className="line-clamp-3 max-w-md text-sm whitespace-pre-line"
          title={row.original.message}
        >
          {row.original.message}
        </p>
      ),
    },
    {
      id: "status",
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge
          color={row.original.status === "resolved" ? "success" : "warning"}
          variant="soft"
        >
          {row.original.status === "resolved" ? "Resolved" : "New"}
        </Badge>
      ),
    },
    {
      id: "created",
      accessorKey: "created",
      header: "Received",
      cell: ({ row }) => <span>{fmt(row.original.created)}</span>,
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => {
        const e = row.original;
        const done = e.status === "resolved";
        return (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onResolve(e.id)}
              disabled={done}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-bold ${
                done
                  ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                  : "cursor-pointer border-green-200 bg-green-50 text-green-700 hover:bg-green-100"
              }`}
            >
              <CheckCircle className="h-3 w-3" /> Resolve
            </button>
            <button
              onClick={() => onDelete(e.id)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-xs font-bold text-red-700 hover:bg-red-100"
            >
              <Trash2 className="h-3 w-3" /> Delete
            </button>
          </div>
        );
      },
    },
  ];
}

export const exportColumns = [
  { key: "name" as const, header: "Name" },
  { key: "email" as const, header: "Email" },
  { key: "topic" as const, header: "Topic" },
  { key: "message" as const, header: "Message" },
  { key: "status" as const, header: "Status" },
  {
    key: "created" as const,
    header: "Received",
    format: (v: unknown) => fmt(String(v ?? "")),
  },
];
