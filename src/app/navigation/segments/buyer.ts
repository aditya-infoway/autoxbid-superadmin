import { baseNavigationObj } from "../baseNavigation";
import { NavigationTree } from "@/@types/navigation";

export const buyer: NavigationTree = {
  ...baseNavigationObj["buyer"],
  type: "collapse",
  path: "/buyer",
  childs: [
    {
      id: "buyer",
      type: "item",
      path: "/buyer",
      title: "Buyer List",
      icon: "buyer",
    },
    {
      id: "buyer.savedauction",
      type: "item",
      path: "/saved-auctions",
      title: "Buyer WishList",
      icon: "buyer",
    },
     {
      id: "buyer.enquiries",
      type: "item",
      path: "/enquiries",
      title: "Enquiries",
      icon: "buyer",
    },
  ],
};
