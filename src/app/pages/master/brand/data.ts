import { URL } from "@/ApiHelper";

export interface Brand {
  id: string;
  companyId?: number;
  categoryId?: string;
  brandName: string;
  logo: string;
  logoFile?: File;
  status: "active" | "inactive";
  createdAt?: string;
}

// "http://localhost:8010/" -> "http://localhost:8010"
const FILE_BASE_URL = URL.localurl.replace(/\/+$/, "");

export const getFileUrl = (path?: string | null, folder = "brand"): string => {
  if (!path) return "";

  // full URL / blob / data URL ho to as-is
  if (/^(https?:|blob:|data:)/i.test(path)) return path;

  // purani rows: sirf filename saved hai (file Uploadimages/<folder>/ me hai)
  if (!path.includes("/")) {
    return `${FILE_BASE_URL}/Uploadimages/${folder}/${path}`;
  }

  // naya format: /Uploadimages/brand/xxx.png
  return `${FILE_BASE_URL}/${path.replace(/^\//, "")}`;
};

export const emptyBrand = (): Brand => ({
  id: "",
  brandName: "",
  categoryId: "",
  logo: "",
  status: "active",
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const mapApiBrandToBrand = (item: any): Brand => ({
  id: String(item.brandId),
  companyId: item.companyId,
  categoryId: item.categoryId != null ? String(item.categoryId) : "",
  brandName: item.brandName,
  logo: getFileUrl(item.logo),
  status: item.status,
  createdAt: item.created,
});
