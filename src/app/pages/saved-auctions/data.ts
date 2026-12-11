// data.ts (or wherever your types are defined)
export type SavedAuctionItem = {
  id: string;
  auctionNo: string;
  vehicle: string;
  savedOn: string;
};

export type SavedAuction = {
  id: string; // We will use Buyer Email or ID as the unique ID for the row
  buyerName: string;
  email: string;
  mobile: string;
  totalSaves: number;
  lastSavedOn: string;
  items: SavedAuctionItem[]; // Array of all cars they saved
};

export const mapApiSavedToSaved = (rows: any[]): SavedAuction[] => {
  const grouped = new Map<string, SavedAuction>();

  rows.forEach((r) => {
    // Use email as unique identifier, or buyerId if available
    const key = r.email || r.fullName; 
    
    if (!grouped.has(key)) {
      grouped.set(key, {
        id: key,
        buyerName: r.fullName,
        email: r.email,
        mobile: r.mobile,
        totalSaves: 0,
        lastSavedOn: r.created,
        items: [],
      });
    }

    const buyer = grouped.get(key)!;
    
    buyer.items.push({
      id: String(r.wishlistId),
      auctionNo: r.auctionNo,
      vehicle: [r.year, r.brand, r.model].filter(Boolean).join(" "),
      savedOn: r.created,
    });

    buyer.totalSaves += 1;
    
    // Keep the latest date
    if (new Date(r.created) > new Date(buyer.lastSavedOn)) {
      buyer.lastSavedOn = r.created;
    }
  });

  return Array.from(grouped.values());
};