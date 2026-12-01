import { URL } from "@/ApiHelper";

export interface Variant {
  id: string;
  categoryId: string;
  brandId: string;
  modelId: string;
  yearId: string;
  logo: string;
  logoFile?: File;
  variantName: string;
  status: "active" | "inactive";
  createdAt?: string;
}

// "http://localhost:8010/" -> "http://localhost:8010"
const FILE_BASE_URL = URL.localurl.replace(/\/+$/, "");

export const getFileUrl = (
  path?: string | null,
  folder = "variant",
): string => {
  if (!path) return "";

  // full URL / blob / data URL ho to as-is
  if (/^(https?:|blob:|data:)/i.test(path)) return path;

  // sirf filename saved ho
  if (!path.includes("/")) {
    return `${FILE_BASE_URL}/Uploadimages/${folder}/${path}`;
  }

  return `${FILE_BASE_URL}/${path.replace(/^\//, "")}`;
};

export const emptyVariant = (): Variant => ({
  id: "",
  categoryId: "",
  brandId: "",
  modelId: "",
  yearId: "",
  logo: "",
  variantName: "",
  status: "active",
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const mapApiVariantToVariant = (item: any): Variant => ({
  id: String(item.variantId),
  categoryId: item.categoryId != null ? String(item.categoryId) : "",
  brandId: String(item.brandId),
  modelId: String(item.modelId),
  yearId: String(item.yearId),
  logo: getFileUrl(item.logo),
  variantName: item.variantName ?? "",
  status: item.status ?? "active",
  createdAt: item.created,
});