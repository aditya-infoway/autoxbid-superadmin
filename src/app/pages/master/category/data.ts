export interface Category {
  id: string;
  categoryName: string;
  status: "active" | "inactive";
  companyId?: number;
  createdAt?: string;
}

export const emptyCategory = (): Category => ({
  id: "",
  categoryName: "",
  status: "active",
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const mapApiCategoryToCategory = (item: any): Category => ({
  id: String(item.categoryId),
  categoryName: item.categoryName,
  status: item.status,
  companyId: item.companyId,
  createdAt: item.created,
});