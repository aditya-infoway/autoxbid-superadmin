import { useSyncExternalStore } from "react";

// Frontend-only temporary storage. Data is cleared when the page is refreshed.

export const COMPANY_TYPES = ["Bank", "NBFC", "Financial Institution"] as const;

export type CompanyType = (typeof COMPANY_TYPES)[number];

export type SellerStatus = "active" | "inactive";

export interface Seller {
  id: string;
  companyCode: string;
  companyName: string;
  companyType: CompanyType;
  contactPersonName: string;
  mobileNo: string;
  city: string;
  status: SellerStatus;
  createdAt: string;
}

export type NewSeller = Pick<
  Seller,
  "companyName" | "companyType" | "contactPersonName" | "mobileNo" | "city"
>;

let sellers: Seller[] = [];
let nextNumber = 1;
const listeners = new Set<() => void>();

const formatCode = (value: number) => `SEL${String(value).padStart(4, "0")}`;

const notify = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => sellers;

export const getNextSellerCode = () => formatCode(nextNumber);

export function addSeller(data: NewSeller): Seller {
  // Fields are copied one by one so passwords and documents are never stored here
  const code = formatCode(nextNumber);

  const seller: Seller = {
    id: code,
    companyCode: code,
    companyName: data.companyName,
    companyType: data.companyType,
    contactPersonName: data.contactPersonName,
    mobileNo: data.mobileNo,
    city: data.city,
    status: "active",
    createdAt: new Date().toISOString(),
  };

  nextNumber += 1;
  sellers = [seller, ...sellers];
  notify();

  return seller;
}

export function removeSellers(ids: string[]) {
  const set = new Set(ids);
  sellers = sellers.filter((seller) => !set.has(seller.id));
  notify();
}

export function removeSeller(id: string) {
  removeSellers([id]);
}

export function toggleSellerStatus(id: string) {
  sellers = sellers.map((seller) =>
    seller.id === id
      ? { ...seller, status: seller.status === "active" ? "inactive" : "active" }
      : seller,
  );
  notify();
}

export function useSellers() {
  return useSyncExternalStore(subscribe, getSnapshot);
}
