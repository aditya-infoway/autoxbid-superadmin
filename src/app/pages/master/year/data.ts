export interface Year {
  id: string;
  categoryId: string;
  brandId: string;
  modelId: string;
  year: string;
  status: "active" | "inactive";
  createdAt?: string;
}

export const emptyYear = (): Year => ({
  id: "",
  categoryId: "",
  brandId: "",
  modelId: "",
  year: "",
  status: "active",
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const mapApiYearToYear = (item: any): Year => ({
  id: String(item.yearId),
  categoryId: item.categoryId != null ? String(item.categoryId) : "",
  brandId: String(item.brandId),
  modelId: String(item.modelId),
  year: String(item.year ?? ""),
  status: item.status ?? "active",
  createdAt: item.created,
});
