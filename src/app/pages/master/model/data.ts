import { URL } from "@/ApiHelper";

export interface Model {
  id: string;
  categoryId: string;
  brandId: string;
  logo: string;
  logoFile?: File;
  modelName: string;
  status: "active" | "inactive";
  createdAt?: string;
}

// "http://localhost:8010/" -> "http://localhost:8010"
const FILE_BASE_URL = URL.localurl.replace(/\/+$/, "");

export const getFileUrl = (
  path?: string | null,
  folder = "model",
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

export const emptyModel = (): Model => ({
  id: "",
  categoryId: "",
  brandId: "",
  logo: "",
  modelName: "",
  status: "active",
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const mapApiModelToModel = (item: any): Model => ({
  id: String(item.modelId),
  categoryId: item.categoryId != null ? String(item.categoryId) : "",
  brandId: String(item.brandId),
  logo: getFileUrl(item.logo),
  modelName: item.modelName ?? "",
  status: item.status ?? "active",
  createdAt: item.created,
});