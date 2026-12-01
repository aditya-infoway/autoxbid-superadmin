// import { baseNavigationObj } from "../baseNavigation";
import { NavigationTree } from "@/@types/navigation";
import { baseNavigationObj } from "../baseNavigation";

export const master: NavigationTree = {
  ...baseNavigationObj["master"],
 childs: [
  // Brand, Model, Variant & Year
  {
    id: "master.category",
    type: "item",
    path: "/master/category",
    title: "Category",
  },
  {
    id: "master.brand",
    type: "item",
    path: "/master/brand",
    title: "Brand",
  },
  {
    id: "master.model",
    type: "item",
    path: "/master/model",
    title: "Model",
  },
    {
    id: "master.year",
    type: "item",
    path: "/master/year",
    title: "Year",
  },
  {
    id: "master.variant",
    type: "item",
    path: "/master/variant",
    title: "Variant",
  },


  // Item Master section
  // { id: "divider-itemmaster", type: "divider" },
]
};
