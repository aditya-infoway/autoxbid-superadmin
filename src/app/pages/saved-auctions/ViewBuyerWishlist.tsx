// ViewBuyerWishlist.tsx
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router";
import {
  getCoreRowModel,
  useReactTable,
  ColumnDef,
} from "@tanstack/react-table";
import { ArrowLeft } from "lucide-react"; // Import an icon for the back button

import { Page } from "@/components/shared/Page";
import { Get, toasterrormsg } from "@/ApiHelper";
import { MasterTable } from "../seller/shared/MasterTable";
import { TextCell } from "../seller/shared/tableCells";
import { Button } from "@/components/ui";

type WishlistRow = {
  wishlistId: string | number;
  year: string;
  brand: string;
  model: string;
  auctionNo: string;
  created: string;
};

export default function ViewBuyerWishlist() {
  const { buyerEmail } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState<WishlistRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fmt = (d: string) =>
    d
      ? new Date(d).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Kolkata",
        })
      : "-";

  useEffect(() => {
    const load = async () => {
      try {
        const res = await Get("master/wishlist/list", {}, true);
        if (res.data?.success) {
          const allData = res.data.data || [];
          const userData = allData.filter(
            (item: any) => item.email === decodeURIComponent(buyerEmail || ""),
          );
          setData(userData);
        } else {
          toasterrormsg(res.data?.message || "Failed to fetch wishlist.");
        }
      } catch {
        toasterrormsg("Something went wrong while fetching wishlist.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [buyerEmail]);

  const columns: ColumnDef<WishlistRow>[] = [
    {
      id: "vehicle",
      header: "Vehicle Details", // More descriptive header
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="text-brand-950 font-semibold">
            {[row.original.year, row.original.brand, row.original.model]
              .filter(Boolean)
              .join(" ")}
          </span>
        </div>
      ),
    },
    {
      id: "auctionNo",
      accessorKey: "auctionNo",
      header: "Auction No.",
      cell: TextCell,
    },
    {
      id: "created",
      accessorKey: "created",
      header: "Saved On",
      cell: ({ row }) => (
        <span className="text-slate-600">{fmt(row.original.created)}</span>
      ),
    },
  ];

  const table = useReactTable({
    data,
    columns,
    getRowId: (row) => String(row.wishlistId),
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <Page title={`Wishlist - ${buyerEmail}`}>
      {/* Changed pb-5 to pt-6 pb-5, and removed the border/bg wrapper from the table */}
      <div className="transition-content w-full pt-6 pb-5">
        {/* --- HEADER SECTION --- */}
        <div className="mb-6 flex w-full flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Left Side: Title and Email */}
          <div className="ml-6">
            <h2 className="text-brand-950 text-xl font-bold dark:text-white">
              Buyer's Saved Auctions
            </h2>
            <p className="text-sm text-slate-500">
              Viewing wishlist for:{" "}
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {decodeURIComponent(buyerEmail || "")}
              </span>
            </p>
          </div>

          {/* Right Side: Back Button */}
          <Button
            variant="outlined"
            onClick={() => navigate("/saved-auctions")}
            className="mr-12 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-300 p-0 text-slate-600 shadow-sm hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Back to Saved Auctions"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2.5} />
          </Button>
        </div>

        {/* --- TABLE SECTION --- */}
        {/* Removed the wrapping div that had the border and background */}
        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading ? "Loading wishlist..." : "No auctions saved by this user."
          }
        />
      </div>
    </Page>
  );
}
