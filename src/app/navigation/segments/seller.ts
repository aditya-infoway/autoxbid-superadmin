import { baseNavigationObj } from "../baseNavigation";
import { NavigationTree } from "@/@types/navigation";

export const seller: NavigationTree = {
  ...baseNavigationObj["seller"],
  type: "collapse",
  path: "/seller",
  childs: [
    {
      id: "seller.list",
      type: "item",
      path: "/seller/list",
      title: "Seller List",
      icon: "seller.list",
    },
    {
      id: "seller.auction",
      type: "item",
      path: "/seller/auction",
      title: "Auction List",
      icon: "seller.auction",
    },
  ],
};
