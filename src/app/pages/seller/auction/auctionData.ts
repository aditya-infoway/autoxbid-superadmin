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

const CURRENT_YEAR = new Date().getFullYear();

export const YEARS = Array.from({ length: CURRENT_YEAR - 1989 }, (_, index) =>
  String(CURRENT_YEAR - index),
);

// ----------------------------------------------------------------------
// Temporary auction list. Data is cleared when the page is refreshed.
// ----------------------------------------------------------------------

export interface Auction {
  auctionNo: string;
  company: string;
  vehicle: string;
  registrationNo: string;
  year: string;
  fuelType: string;
}

let auctions: Auction[] = [];
let nextNumber = 1;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => auctions;

export function addAuction(data: Omit<Auction, "auctionNo">): Auction {
  const auction: Auction = {
    ...data,
    auctionNo: `AUC${String(nextNumber).padStart(4, "0")}`,
  };

  nextNumber += 1;
  auctions = [auction, ...auctions];
  notify();

  return auction;
}

export function removeAuction(auctionNo: string) {
  auctions = auctions.filter((auction) => auction.auctionNo !== auctionNo);
  notify();
}

export function useAuctions() {
  return useSyncExternalStore(subscribe, getSnapshot);
}