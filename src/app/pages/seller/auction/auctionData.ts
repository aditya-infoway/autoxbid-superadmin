import { useSyncExternalStore } from "react";

// ----------------------------------------------------------------------
// Static sample data (frontend only)
// ----------------------------------------------------------------------

export const COMPANIES = [
  {
    id: "1",
    code: "SAMPLE001",
    name: "Sample Finance Company",
    contactPerson: "Sample Person One",
    contactEmail: "one@example.com",
    contactNumber: "9000000001",
  },
  {
    id: "2",
    code: "SAMPLE002",
    name: "Sample Bank",
    contactPerson: "Sample Person Two",
    contactEmail: "two@example.com",
    contactNumber: "9000000002",
  },
  {
    id: "3",
    code: "SAMPLE003",
    name: "Sample NBFC",
    contactPerson: "Sample Person Three",
    contactEmail: "three@example.com",
    contactNumber: "9000000003",
  },
];

export const CATALOG: Record<string, Record<string, string[]>> = {
  Car: {
    "Maruti Suzuki": ["Swift", "Baleno", "Dzire"],
    Hyundai: ["i20", "Creta", "Verna"],
    Tata: ["Nexon", "Punch", "Harrier"],
  },
  "Two Wheeler": {
    Hero: ["Splendor Plus", "Passion Plus"],
    Honda: ["Activa", "Shine"],
    TVS: ["Jupiter", "Apache"],
  },
  "Commercial Vehicle": {
    Tata: ["Ace", "407"],
    Mahindra: ["Bolero Pickup", "Jeeto"],
    "Ashok Leyland": ["Dost", "Bada Dost"],
  },
};

export const FUEL_TYPES = ["Petrol", "Diesel", "CNG", "LPG", "EV", "Hybrid"];

export const TRANSMISSIONS = [
  "Manual",
  "Automatic",
  "AMT",
  "CVT",
  "DCT",
  "IMT",
];

export const OWNERSHIPS = [
  "1st Owner",
  "2nd Owner",
  "3rd Owner",
  "4th Owner",
  "5th Owner & Above",
];

export const VEHICLE_CONDITIONS = [
  "Excellent",
  "Good",
  "Average",
  "Poor",
  "Accident Damaged",
  "Non-Running",
];

export const INSURANCE_STATUSES = ["Active", "Expired", "No Insurance"];

export const BATTERY_CONDITIONS = [
  "Excellent",
  "Good",
  "Average",
  "Weak",
  "Needs Replacement",
  "Not Applicable",
];

export const TYRE_CONDITIONS = [
  "New",
  "Excellent",
  "Good",
  "Average",
  "Worn Out",
  "Needs Replacement",
];

export const YES_NO = ["Yes", "No"];
export const GST_RATES = ["0%", "5%", "12%", "18%", "28%"];
export const PAYMENT_DEADLINES = ["Same Day", "3 Days", "1 Week"];
export const AUCTION_TYPES = ["Open", "Closed"];

const CURRENT_YEAR = new Date().getFullYear();

export const YEARS = Array.from({ length: CURRENT_YEAR - 1989 }, (_, index) =>
  String(CURRENT_YEAR - index),
);

// ----------------------------------------------------------------------
// Auction status
// ----------------------------------------------------------------------

export type AuctionStatus = "draft" | "upcoming" | "live";

export const AUCTION_STATUS_LABELS: Record<AuctionStatus, string> = {
  draft: "Draft",
  upcoming: "Upcoming",
  live: "Live",
};

// startAt format: "YYYY-MM-DD HH:mm"
export function getPublishStatus(startAt: string): AuctionStatus {
  const start = new Date(startAt.replace(" ", "T"));

  if (Number.isNaN(start.getTime())) return "upcoming";

  return start.getTime() <= Date.now() ? "live" : "upcoming";
}

// ----------------------------------------------------------------------
// Temporary auction list. Data is cleared when the page is refreshed.
// ----------------------------------------------------------------------

export interface Auction {
  id: string;
  auctionNo: string;
  company: string;
  vehicle: string;
  registrationNo: string;
  year: string;
  fuelType: string;
  startingBid: string;
  startAt: string;
  status: AuctionStatus;
  createdAt: string;
}

export type NewAuction = Pick<
  Auction,
  | "company"
  | "vehicle"
  | "registrationNo"
  | "year"
  | "fuelType"
  | "startingBid"
  | "startAt"
  | "status"
>;

let auctions: Auction[] = [];
let nextNumber = 1;
const listeners = new Set<() => void>();

const formatNo = (value: number) => `AUC${String(value).padStart(4, "0")}`;

const notify = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => auctions;

export const getNextAuctionNo = () => formatNo(nextNumber);

export function addAuction(data: NewAuction): Auction {
  const auctionNo = formatNo(nextNumber);

  const auction: Auction = {
    id: auctionNo,
    auctionNo,
    ...data,
    createdAt: new Date().toISOString(),
  };

  nextNumber += 1;
  auctions = [auction, ...auctions];
  notify();

  return auction;
}

export function removeAuctions(ids: string[]) {
  const set = new Set(ids);
  auctions = auctions.filter((auction) => !set.has(auction.id));
  notify();
}

export function removeAuction(id: string) {
  removeAuctions([id]);
}

export function useAuctions() {
  return useSyncExternalStore(subscribe, getSnapshot);
}

export interface Auction {
  id: string; // Maps to auctionId
  auctionNo: string;
  company: string;
  vehicle: string;
  registrationNo: string;
  year: string;
  fuelType: string;
  startingBid: string;
  startAt: string;
  status: AuctionStatus;
  createdAt: string;
}

export const mapApiAuctionToAuction = (item: any): Auction => ({
  id: String(item.auctionId ?? ""),
  auctionNo: String(item.auctionNo ?? ""),
  company: String(item.companyName ?? item.sellerId ?? "-"), // Use sellerId or join company name
  vehicle: `${item.brand || ""} ${item.model || ""}`.trim() || "-",
  registrationNo: String(item.registrationNo ?? "-"),
  year: String(item.year ?? "-"),
  fuelType: String(item.fuelType ?? "-"),
  startingBid: String(item.startingBid ?? "-"),
  startAt: String(item.auctionStart ?? "-"),
  status: (item.status as AuctionStatus) || "draft",
  createdAt: String(item.created ?? ""),
});
