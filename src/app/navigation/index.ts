// import { accountingMaster } from "./segments/accountingMaster";
import { buyer } from "./segments/buyer";
import { dashboards } from "./segments/dashboards";
// import { enquiryMaster } from "./segments/enquiryMaster";
// import { itemMaster } from "./segments/itemMaster";

import { logout } from "./segments/logout";
import { master } from "./segments/master";
// import { purchaseMaster } from "./segments/purchaseMaster";
// import { stockReport } from "./segments/stockReport";
// import { userMaster } from "./segments/userMaster";
// import { followups } from "./segments/followups";
import { seller } from "./segments/seller";

export const navigation = [
  dashboards,
  master,
  // itemMaster,

 
  // followups,
  // enquiryMaster,
  // accountingMaster,
  // purchaseMaster,
  // stockReport,
  // userMaster,
  seller,
  buyer,
  logout,
];