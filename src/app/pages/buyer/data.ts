export type Buyer = {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  buyerType: "dealer" | "individual";
  status: "pending" | "active" | "blocked";
  created: string;
};

export const mapApiBuyerToBuyer = (apiData: any): Buyer => ({
  id: String(apiData.buyerId),
  fullName: apiData.fullName,
  email: apiData.email,
  mobile: apiData.mobile,
  buyerType: apiData.buyerType,
  status: apiData.status,
  created: apiData.created,
});