// Import Dependencies
import { useState } from "react";
import { useNavigate } from "react-router";
import {
  MagnifyingGlassIcon,
  PlusIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";

// Local Imports
import { Page } from "@/components/shared/Page";
import { Button, Card, Input } from "@/components/ui";
import { removeAuction, useAuctions } from "./auctionData";

// ----------------------------------------------------------------------

const PAGE_SIZE = 10;

const COLUMNS = [
  "Auction No.",
  "Company",
  "Vehicle",
  "Registration No.",
  "Year",
  "Fuel Type",
  "Actions",
];

export default function AuctionListPage() {
  const navigate = useNavigate();
  const auctions = useAuctions();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [deleteNo, setDeleteNo] = useState<string | null>(null);

  const query = search.trim().toLowerCase();

  const filtered = auctions.filter((auction) =>
    Object.values(auction).some((value) =>
      String(value).toLowerCase().includes(query),
    ),
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const rows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  return (
    <Page title="Auction List">
      <div className="transition-content w-full px-(--margin-x) pb-8">
        <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between lg:py-6">
          <h2 className="dark:text-dark-50 text-xl font-medium text-gray-800 lg:text-2xl">
            Auction List
          </h2>
          <Button
            color="primary"
            className="w-full gap-2 sm:w-auto"
            onClick={() => navigate("/seller/auction/create")}
          >
            <PlusIcon className="size-4.5" />
            <span>Add Auction</span>
          </Button>
        </div>

        <Card>
          <div className="p-4">
            <Input
              classNames={{ root: "w-full sm:max-w-xs" }}
              aria-label="Search auctions"
              placeholder="Search auctions..."
              prefix={<MagnifyingGlassIcon className="size-4.5" />}
              value={search}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left whitespace-nowrap">
              <thead>
                <tr className="dark:bg-dark-600 bg-gray-100">
                  {COLUMNS.map((column) => (
                    <th
                      key={column}
                      className="dark:text-dark-50 px-4 py-3 text-xs font-semibold text-gray-800 uppercase"
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="dark:divide-dark-500 divide-y divide-gray-200">
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={COLUMNS.length}
                      className="dark:text-dark-300 px-4 py-10 text-center text-sm text-gray-500"
                    >
                      {query
                        ? "No auctions match your search."
                        : "No auctions added yet."}
                    </td>
                  </tr>
                ) : (
                  rows.map((auction) => (
                    <tr key={auction.auctionNo} className="text-sm">
                      <td className="px-4 py-3 font-medium">
                        {auction.auctionNo}
                      </td>
                      <td className="px-4 py-3">{auction.company}</td>
                      <td className="px-4 py-3">{auction.vehicle}</td>
                      <td className="px-4 py-3">{auction.registrationNo}</td>
                      <td className="px-4 py-3">{auction.year}</td>
                      <td className="px-4 py-3">{auction.fuelType}</td>
                      <td className="px-4 py-3">
                        {deleteNo === auction.auctionNo ? (
                          <div className="flex gap-2">
                            <Button
                              color="error"
                              onClick={() => {
                                removeAuction(auction.auctionNo);
                                setDeleteNo(null);
                              }}
                            >
                              Confirm
                            </Button>
                            <Button onClick={() => setDeleteNo(null)}>
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="flat"
                            color="error"
                            isIcon
                            className="size-8 rounded-full"
                            aria-label={`Delete ${auction.auctionNo}`}
                            onClick={() => setDeleteNo(auction.auctionNo)}
                          >
                            <TrashIcon className="size-4.5" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col items-center justify-between gap-3 p-4 sm:flex-row">
            <span className="dark:text-dark-300 text-sm text-gray-500">
              Page {currentPage} of {totalPages} ({filtered.length} records)
            </span>
            <div className="flex gap-2">
              <Button
                variant="outlined"
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outlined"
                disabled={currentPage === totalPages}
                onClick={() => setPage(currentPage + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </Page>
  );
}