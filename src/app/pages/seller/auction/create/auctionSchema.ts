import * as yup from "yup";
import {
  TruckIcon,
  Cog6ToothIcon,
  MapPinIcon,
  PhotoIcon,
  DocumentTextIcon,
  BanknotesIcon,
  CalendarDaysIcon,
  ClipboardDocumentCheckIcon,
  BuildingOfficeIcon,
} from "@heroicons/react/24/outline";

export interface FormValues {
  sellerId: string;
  status: string;
  category: string;
  brand: string;
  model: string;
  year: string;
  registrationNo: string;
  registrationState: string;
  rtoCode: string;
  chassisNo: string;
  engineNo: string;
  fuelType: string;
  transmission: string;
  ownership: string;
  kmDriven: string;
  vehicleColor: string;
  engineCapacity: string;
  vehicleCondition: string;
  insuranceStatus: string;
  insuranceExpiry: string;
  batteryCondition: string;
  tyreCondition: string;
  yardState: string;
  yardCity: string;
  yardName: string;
  yardAddress: string;
  yardContactPerson: string;
  yardContactNumber: string;
  inspectionAvailable: string;
  inspectionStartDate: string;
  inspectionEndDate: string;
  inspectionFrom: string;
  inspectionTo: string;
  startingBid: string;
  reservePrice: string;
  bidIncrement: string;
  securityDeposit: string;
  buyerFee: string;
  gstRate: string;
  paymentDeadline: string;
  auctionType: string;
  auctionStart: string;
  auctionEnd: string;
  autoExtension: string;
  extensionMinutes: string;
  maxExtensions: string;
  terms: string;
  isSponsored: boolean;
}

const MOBILE_REGEX = /^[6-9]\d{9}$/;
const MONEY_REGEX = /^\d{1,10}(\.\d{1,2})?$/;

const requiredText = (label: string) =>
  yup.string().trim().required(`${label} is required`);
const optionalText = () => yup.string().trim().defined();
const money = (label: string) =>
  requiredText(label).matches(MONEY_REGEX, "Enter a valid amount");

const requiredWhen = (
  label: string,
  field: keyof FormValues,
  expected: string,
) =>
  yup
    .string()
    .trim()
    .defined()
    .test("required-when", `${label} is required`, function (value) {
      return this.parent[field] !== expected || Boolean(value);
    });

export const schema: yup.ObjectSchema<FormValues> = yup.object({
  sellerId: yup.string().required("Company is required"),
  status: yup.string().required("Status is required"),
  category: requiredText("Category"),
  brand: requiredText("Brand"),
  model: requiredText("Model"),
  year: requiredText("Manufacturing Year"),
  registrationNo: requiredText("Registration Number").matches(
    /^[A-Z0-9 -]{5,15}$/i,
    "Enter a valid registration number",
  ),
  registrationState: requiredText("Registration State"),
  rtoCode: requiredText("RTO Code").matches(
    /^[A-Z0-9 -]{2,8}$/i,
    "Enter a valid RTO code",
  ),
  chassisNo: requiredText("Chassis Number").matches(
    /^[A-Z0-9-]{5,25}$/i,
    "Use 5 to 25 letters, numbers or hyphens",
  ),
  engineNo: requiredText("Engine Number").matches(
    /^[A-Z0-9-]{5,25}$/i,
    "Use 5 to 25 letters, numbers or hyphens",
  ),
  fuelType: requiredText("Fuel Type"),
  transmission: requiredText("Transmission"),
  ownership: requiredText("Ownership"),
  kmDriven: requiredText("KM Driven").matches(
    /^\d{1,7}$/,
    "Enter numbers only (up to 7 digits)",
  ),
  vehicleColor: optionalText().max(20, "Color can be up to 20 characters"),
  engineCapacity: optionalText().test(
    "capacity",
    "Enter numbers only",
    (value) => !value || /^\d{1,5}$/.test(value),
  ),
  vehicleCondition: requiredText("Vehicle Condition"),
  insuranceStatus: requiredText("Insurance Status"),
  insuranceExpiry: yup
    .string()
    .defined()
    .test("expiry", "Insurance Expiry Date is required", function (value) {
      const status = this.parent.insuranceStatus;
      return (status !== "Active" && status !== "Expired") || Boolean(value);
    }),
  batteryCondition: optionalText(),
  tyreCondition: optionalText(),
  yardState: requiredText("Yard State"),
  yardCity: requiredText("Yard City"),
  yardName: requiredText("Yard Name"),
  yardAddress: requiredText("Yard Address"),
  yardContactPerson: requiredText("Yard Contact Person"),
  yardContactNumber: requiredText("Yard Contact Number").matches(
    MOBILE_REGEX,
    "Enter a valid 10-digit mobile number",
  ),
  inspectionAvailable: requiredText("Inspection Available"),
  inspectionStartDate: requiredWhen(
    "Inspection Start Date",
    "inspectionAvailable",
    "Yes",
  ),
  inspectionEndDate: requiredWhen(
    "Inspection End Date",
    "inspectionAvailable",
    "Yes",
  ).test(
    "end-after-start",
    "End date cannot be before start date",
    function (value) {
      const start = this.parent.inspectionStartDate;
      return !value || !start || value >= start;
    },
  ),
  inspectionFrom: requiredWhen(
    "Inspection Time From",
    "inspectionAvailable",
    "Yes",
  ),
  inspectionTo: requiredWhen(
    "Inspection Time To",
    "inspectionAvailable",
    "Yes",
  ).test(
    "to-after-from",
    "End time must be after start time",
    function (value) {
      const from = this.parent.inspectionFrom;
      return !value || !from || value > from;
    },
  ),
  startingBid: money("Starting Bid Amount").test(
    "positive",
    "Starting Bid must be greater than 0",
    (value) => Number(value) > 0,
  ),
  reservePrice: optionalText().test(
    "amount",
    "Enter a valid amount",
    (value) => !value || MONEY_REGEX.test(value),
  ),
  bidIncrement: money("Bid Increment Amount").test(
    "positive",
    "Bid Increment must be greater than 0",
    (value) => Number(value) > 0,
  ),
  securityDeposit: money("Security Deposit (EMD)"),
  buyerFee: money("Buyer Fee"),
  gstRate: requiredText("Applicable GST"),
  paymentDeadline: requiredText("Payment Deadline"),
  auctionType: requiredText("Auction Type"),
  auctionStart: requiredText("Auction Start Date/Time"),
  auctionEnd: requiredText("Auction End Date/Time").test(
    "end-after-start",
    "Auction End must be after Auction Start",
    function (value) {
      const start = this.parent.auctionStart;
      return !value || !start || value > start;
    },
  ),
  autoExtension: requiredText("Auto Extension"),
  extensionMinutes: requiredWhen("Extension Duration", "autoExtension", "Yes"),
  maxExtensions: requiredWhen("Maximum Extensions", "autoExtension", "Yes"),
  terms: requiredText("Auction Terms & Conditions"),
  isSponsored: yup.boolean().required(),
});

export const DEFAULT_VALUES: FormValues = {
  sellerId: "",
  status: "draft",
  category: "",
  brand: "",
  model: "",
  year: "",
  registrationNo: "",
  registrationState: "",
  rtoCode: "",
  chassisNo: "",
  engineNo: "",
  fuelType: "",
  transmission: "",
  ownership: "",
  kmDriven: "",
  vehicleColor: "",
  engineCapacity: "",
  vehicleCondition: "",
  insuranceStatus: "",
  insuranceExpiry: "",
  batteryCondition: "",
  tyreCondition: "",
  yardState: "",
  yardCity: "",
  yardName: "",
  yardAddress: "",
  yardContactPerson: "",
  yardContactNumber: "",
  inspectionAvailable: "",
  inspectionStartDate: "",
  inspectionEndDate: "",
  inspectionFrom: "",
  inspectionTo: "",
  startingBid: "",
  reservePrice: "",
  bidIncrement: "",
  securityDeposit: "",
  buyerFee: "",
  gstRate: "",
  paymentDeadline: "",
  auctionType: "",
  auctionStart: "",
  auctionEnd: "",
  autoExtension: "No",
  extensionMinutes: "",
  maxExtensions: "",
  terms: "",
  isSponsored: false,
};

export const STEPS = [
  { title: "Company Details", icon: BuildingOfficeIcon, fields: ["sellerId"] },
  {
    title: "Vehicle Information",
    icon: TruckIcon,
    fields: [
      "category",
      "brand",
      "model",
      "year",
      "registrationNo",
      "registrationState",
      "rtoCode",
      "chassisNo",
      "engineNo",
    ],
  },
  {
    title: "Vehicle Specifications",
    icon: Cog6ToothIcon,
    fields: [
      "fuelType",
      "transmission",
      "ownership",
      "kmDriven",
      "vehicleColor",
      "engineCapacity",
      "vehicleCondition",
      "insuranceStatus",
      "insuranceExpiry",
      "batteryCondition",
      "tyreCondition",
    ],
  },
  {
    title: "Location & Inspection",
    icon: MapPinIcon,
    fields: [
      "yardState",
      "yardCity",
      "yardName",
      "yardAddress",
      "yardContactPerson",
      "yardContactNumber",
      "inspectionAvailable",
      "inspectionStartDate",
      "inspectionEndDate",
      "inspectionFrom",
      "inspectionTo",
    ],
  },
  { title: "Vehicle Images", icon: PhotoIcon, fields: [] },
  { title: "Vehicle Documents", icon: DocumentTextIcon, fields: [] },
  {
    title: "Auction Pricing",
    icon: BanknotesIcon,
    fields: [
      "startingBid",
      "reservePrice",
      "bidIncrement",
      "securityDeposit",
      "buyerFee",
      "gstRate",
      "paymentDeadline",
    ],
  },
  {
    title: "Auction Schedule",
    icon: CalendarDaysIcon,
    fields: [
      "auctionType",
      "auctionStart",
      "auctionEnd",
      "autoExtension",
      "extensionMinutes",
      "maxExtensions",
      "terms",
    ],
  },
  { title: "Preview & Publish", icon: ClipboardDocumentCheckIcon, fields: [] },
] as const;
