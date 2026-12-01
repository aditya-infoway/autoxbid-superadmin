import { useSyncExternalStore } from "react";

// Frontend-only temporary storage. Data is cleared when the page is refreshed.

export const COMPANY_TYPES = ["Bank", "NBFC", "Financial Institution"] as const;

export type CompanyType = (typeof COMPANY_TYPES)[number];

export interface Seller {
  companyCode: string;
  companyName: string;
  companyType: CompanyType;
  contactPersonName: string;
  mobileNo: string;
  city: string;
}

export type NewSeller = Omit<Seller, "companyCode">;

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
  const seller: Seller = {
    companyCode: formatCode(nextNumber),
    companyName: data.companyName,
    companyType: data.companyType,
    contactPersonName: data.contactPersonName,
    mobileNo: data.mobileNo,
    city: data.city,
  };

  nextNumber += 1;
  sellers = [seller, ...sellers];
  notify();

  return seller;
}

export function removeSeller(companyCode: string) {
  sellers = sellers.filter((seller) => seller.companyCode !== companyCode);
  notify();
}

export function useSellers() {
  return useSyncExternalStore(subscribe, getSnapshot);
}