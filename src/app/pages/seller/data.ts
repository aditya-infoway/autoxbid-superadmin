export type SellerStatus = "active" | "inactive";

export interface Seller {
  id: string; // sellerId as string
  sellerCode: string;
  companyName: string;
  companyType: string;
  contactName: string;
  contactMobile: string;
  city: string;
  status: SellerStatus;
  // extra (for completeness / future edit page)
  designation?: string;
  contactEmail?: string;
  loginEmail?: string;
  country?: string;
  state?: string;
  address?: string;
  pinCode?: string;
}

export const COMPANY_TYPES = ["Bank", "NBFC", "Financial Institution"] as const;
export type CompanyType = (typeof COMPANY_TYPES)[number];

export const mapApiSellerToSeller = (item: any): Seller => ({
  id: String(item.sellerId ?? ""),
  sellerCode: String(item.sellerCode ?? ""),
  companyName: String(item.companyName ?? ""),
  companyType: String(item.companyType ?? ""),
  contactName: String(item.contactName ?? ""),
  contactMobile: String(item.contactMobile ?? ""),
  city: String(item.city ?? ""),
  status: item.status === "inactive" ? "inactive" : "active",
  designation: item.designation ?? "",
  contactEmail: item.contactEmail ?? "",
  loginEmail: item.loginEmail ?? "",
  country: item.country ?? "",
  state: item.state ?? "",
  address: item.address ?? "",
  pinCode: item.pinCode ?? "",
});
