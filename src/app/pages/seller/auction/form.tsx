// Import Dependencies
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import { useNavigate } from "react-router";
import { useForm, useWatch } from "react-hook-form";
import type { FieldErrors } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Quill from "quill";
import "quill/dist/quill.core.css";
import dayjs from "dayjs";
import { useDropzone } from "react-dropzone";
import type { Accept, FileRejection } from "react-dropzone";
import { City, State } from "country-state-city";
import {
  Menu,
  MenuButton,
  MenuItem,
  MenuItems,
  Transition,
} from "@headlessui/react";
import {
  BanknotesIcon,
  BoldIcon,
  BuildingOffice2Icon,
  CalendarDaysIcon,
  CheckIcon,
  ChevronDownIcon,
  ClipboardDocumentCheckIcon,
  Cog6ToothIcon,
  DocumentTextIcon,
  ItalicIcon,
  ListBulletIcon,
  MapPinIcon,
  NumberedListIcon,
  PhotoIcon,
  TruckIcon,
  UnderlineIcon,
} from "@heroicons/react/24/outline";
import { CloudArrowUpIcon } from "@heroicons/react/24/solid";
import clsx from "clsx";
import { toast } from "sonner";

// Local Imports
import { Page } from "@/components/shared/Page";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { Button, Card, Input, Textarea } from "@/components/ui";
import { FileItem } from "@/components/shared/form/FileItem";
import { DatePicker } from "@/components/shared/form/Datepicker";
import { useUnsavedChanges } from "@/app/contexts/unsavedChanges/context";
import {
  addAuction,
  AUCTION_STATUS_LABELS,
  AUCTION_TYPES,
  BATTERY_CONDITIONS,
  CATALOG,
  COMPANIES,
  FUEL_TYPES,
  getNextAuctionNo,
  getPublishStatus,
  GST_RATES,
  INSURANCE_STATUSES,
  OWNERSHIPS,
  PAYMENT_DEADLINES,
  TRANSMISSIONS,
  TYRE_CONDITIONS,
  VEHICLE_CONDITIONS,
  YEARS,
  YES_NO,
} from "./auctionData";
import type { AuctionStatus } from "./auctionData";

// ----------------------------------------------------------------------
// Types and validation
// ----------------------------------------------------------------------

interface FormValues {
  companyId: string;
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
}

type SelectName =
  | "companyId"
  | "category"
  | "brand"
  | "model"
  | "year"
  | "registrationState"
  | "fuelType"
  | "transmission"
  | "ownership"
  | "vehicleCondition"
  | "insuranceStatus"
  | "batteryCondition"
  | "tyreCondition"
  | "yardState"
  | "yardCity"
  | "inspectionAvailable"
  | "gstRate"
  | "paymentDeadline"
  | "auctionType"
  | "autoExtension";

const MOBILE_REGEX = /^[6-9]\d{9}$/;
const MONEY_REGEX = /^\d{1,10}(\.\d{1,2})?$/;

const requiredText = (label: string) =>
  yup.string().trim().required(`${label} is required`);

const optionalText = () => yup.string().trim().defined();

const money = (label: string) =>
  requiredText(label).matches(MONEY_REGEX, "Enter a valid amount");

// Required only when another field has the expected value
const requiredWhen = (label: string, field: keyof FormValues, expected: string) =>
  yup
    .string()
    .trim()
    .defined()
    .test("required-when", `${label} is required`, function (value) {
      return this.parent[field] !== expected || Boolean(value);
    });

const schema: yup.ObjectSchema<FormValues> = yup.object({
  companyId: requiredText("Company"),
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
  vehicleColor: requiredText("Vehicle Color").matches(
    /^#[0-9A-F]{6}$/i,
    "Pick a color or enter a code such as #FF0000",
  ),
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
  ).test("end-after-start", "End date cannot be before start date", function (value) {
    const start = this.parent.inspectionStartDate;
    return !value || !start || value >= start;
  }),
  inspectionFrom: requiredWhen(
    "Inspection Time From",
    "inspectionAvailable",
    "Yes",
  ),
  inspectionTo: requiredWhen(
    "Inspection Time To",
    "inspectionAvailable",
    "Yes",
  ).test("to-after-from", "End time must be after start time", function (value) {
    const from = this.parent.inspectionFrom;
    return !value || !from || value > from;
  }),
  startingBid: money("Starting Bid Amount").test(
    "positive",
    "Starting Bid must be greater than 0",
    (value) => Number(value) > 0,
  ),
  reservePrice: optionalText()
    .test(
      "amount",
      "Enter a valid amount",
      (value) => !value || MONEY_REGEX.test(value),
    )
    .test(
      "reserve-min",
      "Reserve Price cannot be less than Starting Bid",
      function (value) {
        const start = Number(this.parent.startingBid);
        return !value || !(start > 0) || Number(value) >= start;
      },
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
  extensionMinutes: requiredWhen(
    "Extension Duration",
    "autoExtension",
    "Yes",
  ).test(
    "minutes",
    "Enter minutes between 1 and 1440",
    (value) =>
      !value ||
      (/^\d{1,4}$/.test(value) && Number(value) >= 1 && Number(value) <= 1440),
  ),
  maxExtensions: requiredWhen(
    "Maximum Extensions",
    "autoExtension",
    "Yes",
  ).test(
    "max",
    "Enter a number between 1 and 20",
    (value) =>
      !value ||
      (/^\d{1,2}$/.test(value) && Number(value) >= 1 && Number(value) <= 20),
  ),
  terms: requiredText("Auction Terms & Conditions"),
});

const DEFAULT_VALUES: FormValues = {
  companyId: "",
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
};

// ----------------------------------------------------------------------
// Steps
// ----------------------------------------------------------------------

const STEPS: {
  title: string;
  icon: typeof TruckIcon;
  fields: (keyof FormValues)[];
}[] = [
    {
      title: "Company Details",
      icon: BuildingOffice2Icon,
      fields: ["companyId"],
    },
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
    {
      title: "Vehicle Images",
      icon: PhotoIcon,
      fields: [],
    },
    {
      title: "Vehicle Documents",
      icon: DocumentTextIcon,
      fields: [],
    },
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
    {
      title: "Preview & Publish",
      icon: ClipboardDocumentCheckIcon,
      fields: [],
    },
  ];

const IMAGE_STEP = 4;
const DOCUMENT_STEP = 5;
const LAST_STEP = STEPS.length - 1;

const toOptions = (values: string[]) =>
  values.map((value) => ({ value, label: value }));

// Registration State stores the state name
const STATE_OPTIONS = State.getStatesOfCountry("IN").map((item) => ({
  value: item.name,
  label: item.name,
}));

// Yard State stores the state code, so cities can be loaded from it
const YARD_STATE_OPTIONS = State.getStatesOfCountry("IN").map((item) => ({
  value: item.isoCode,
  label: item.name,
}));

const GST_OPTIONS = GST_RATES.map((rate) => ({
  value: rate,
  label: `${rate}%`,
}));

// ----------------------------------------------------------------------
// File fields
// ----------------------------------------------------------------------

type FileKey =
  | "front"
  | "rear"
  | "left"
  | "right"
  | "interior"
  | "odometer"
  | "engine"
  | "damage"
  | "rcBook"
  | "insurance"
  | "noc"
  | "financeAuth"
  | "inspectionReports"
  | "otherDocuments"
  | "termsFile";

interface FileField {
  key: FileKey;
  label: string;
  required: boolean;
  multiple: boolean;
}

type FileMap = Partial<Record<FileKey, File[]>>;
type FileErrors = Partial<Record<FileKey, string>>;

const IMAGE_FIELDS: FileField[] = [
  { key: "front", label: "Front Image", required: true, multiple: false },
  { key: "rear", label: "Rear Image", required: true, multiple: false },
  { key: "left", label: "Left Side Image", required: true, multiple: false },
  { key: "right", label: "Right Side Image", required: true, multiple: false },
  { key: "interior", label: "Interior Images", required: false, multiple: true },
  { key: "odometer", label: "Odometer Image", required: false, multiple: false },
  { key: "engine", label: "Engine Image", required: false, multiple: false },
  { key: "damage", label: "Damage Image", required: false, multiple: false },
];

const DOCUMENT_FIELDS: FileField[] = [
  { key: "rcBook", label: "RC Book", required: true, multiple: false },
  { key: "insurance", label: "Insurance", required: false, multiple: false },
  { key: "noc", label: "NOC", required: false, multiple: false },
  {
    key: "financeAuth",
    label: "Finance Company Authorization",
    required: false,
    multiple: false,
  },
  {
    key: "inspectionReports",
    label: "Inspection Reports",
    required: false,
    multiple: true,
  },
  {
    key: "otherDocuments",
    label: "Other Documents",
    required: false,
    multiple: true,
  },
];

const TERMS_FILE: FileField = {
  key: "termsFile",
  label: "Terms & Conditions File",
  required: false,
  multiple: false,
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const IMAGE_TYPES: Accept = {
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
};

const DOCUMENT_TYPES: Accept = {
  "application/pdf": [".pdf"],
  ...IMAGE_TYPES,
};

const TERMS_TYPES: Accept = {
  "application/pdf": [".pdf"],
  "application/msword": [".doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    ".docx",
  ],
};

// ----------------------------------------------------------------------
// Required label
// ----------------------------------------------------------------------

function RequiredLabel({ text }: { text: string }) {
  return (
    <>
      {text} <span className="text-error dark:text-error-light">*</span>
    </>
  );
}

// ----------------------------------------------------------------------
// Dropdown
// ----------------------------------------------------------------------

interface DropdownProps {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
  required?: boolean;
}

function Dropdown({
  label,
  options,
  value,
  onChange,
  error,
  disabled,
  required = true,
}: DropdownProps) {
  const selected = options.find((option) => option.value === value);

  return (
    <div className="input-root">
      <span className="input-label">
        {required ? <RequiredLabel text={label} /> : label}
      </span>
      <Menu as="div" className="relative mt-1.5 block w-full text-start">
        <MenuButton
          type="button"
          disabled={disabled}
          className={clsx(
            "form-input-base form-input flex w-full items-center justify-between gap-2 text-start",
            error
              ? "border-error dark:border-error-lighter"
              : disabled
                ? "bg-gray-150 dark:border-dark-500 dark:bg-dark-600 cursor-not-allowed border-gray-300 opacity-60"
                : "focus:border-primary-600 dark:border-dark-450 dark:hover:border-dark-400 dark:focus:border-primary-500 cursor-pointer border-gray-300 hover:border-gray-400",
          )}
        >
          {({ open }: { open: boolean }) => (
            <>
              <span
                className={clsx(
                  "truncate",
                  !selected && "dark:text-dark-300 text-gray-400",
                )}
              >
                {selected?.label ?? `Select ${label}`}
              </span>
              <ChevronDownIcon
                className={clsx(
                  "size-4 shrink-0 transition-transform",
                  open && "rotate-180",
                )}
                aria-hidden="true"
              />
            </>
          )}
        </MenuButton>
        <Transition
          as={Fragment}
          enter="transition ease-out"
          enterFrom="opacity-0 translate-y-2"
          enterTo="opacity-100 translate-y-0"
          leave="transition ease-in"
          leaveFrom="opacity-100 translate-y-0"
          leaveTo="opacity-0 translate-y-2"
        >
          <MenuItems className="dark:border-dark-500 dark:bg-dark-700 absolute z-100 mt-1.5 max-h-60 w-full min-w-[11rem] overflow-y-auto rounded-lg border border-gray-300 bg-white py-1 font-medium shadow-lg shadow-gray-200/50 outline-hidden dark:shadow-none">
            {options.map((option) => (
              <MenuItem key={option.value}>
                {({ focus }) => (
                  <button
                    type="button"
                    onClick={() => onChange(option.value)}
                    className={clsx(
                      "flex min-h-9 w-full items-center px-3 py-1.5 text-start tracking-wide outline-hidden transition-colors",
                      focus &&
                      "dark:bg-dark-600 dark:text-dark-100 bg-gray-100 text-gray-800",
                      option.value === value &&
                      "text-primary-600 dark:text-primary-400",
                    )}
                  >
                    {option.label}
                  </button>
                )}
              </MenuItem>
            ))}
          </MenuItems>
        </Transition>
      </Menu>
      {error && (
        <span className="text-error dark:text-error-light mt-1 block text-xs">
          {error}
        </span>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------
// Date field (uses your DatePicker)
// ----------------------------------------------------------------------

interface DateFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  withTime?: boolean;
  disabled?: boolean;
  error?: string;
}

function DateField({
  label,
  value,
  onChange,
  required,
  withTime,
  disabled,
  error,
}: DateFieldProps) {
  return (
    <DatePicker
      label={required ? <RequiredLabel text={label} /> : label}
      placeholder={withTime ? "Choose date and time..." : "Choose date..."}
      value={value}
      options={
        withTime
          ? {
            enableTime: true,
            time_24hr: true,
            dateFormat: "Y-m-d H:i",
            disableMobile: true,
          }
          : { dateFormat: "Y-m-d", disableMobile: true }
      }
      disabled={disabled}
      onChange={(dates: Date[]) =>
        onChange(
          dates[0]
            ? dayjs(dates[0]).format(withTime ? "YYYY-MM-DD HH:mm" : "YYYY-MM-DD")
            : "",
        )
      }
      error={error}
    />
  );
}

// ----------------------------------------------------------------------
// File upload box (same design as your Dropzone)
// ----------------------------------------------------------------------

interface FileDropzoneProps {
  label: ReactNode;
  accept: Accept;
  formats: string;
  multiple: boolean;
  files: File[];
  error?: string;
  onAdd: (files: File[]) => void;
  onRemove: (index: number) => void;
  onReject: (message: string) => void;
}

function FileDropzone({
  label,
  accept,
  formats,
  multiple,
  files,
  error,
  onAdd,
  onRemove,
  onReject,
}: FileDropzoneProps) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept,
    maxSize: MAX_FILE_SIZE,
    multiple,
    onDropAccepted: (accepted: File[]) => onAdd(accepted),
    onDropRejected: (rejections: FileRejection[]) => {
      const code = rejections[0]?.errors[0]?.code;

      if (code === "file-too-large") onReject("Each file must be 5 MB or smaller");
      else if (code === "too-many-files") onReject("Select only one file");
      else onReject(`Only ${formats} files are allowed`);
    },
  });

  return (
    <div className="min-w-0">
      <p className="dark:text-dark-100 font-medium text-gray-800">{label}</p>
      <p className="mt-1 text-xs">
        You can upload {formats} files up to 5 MB
        {multiple ? " (several files allowed)." : "."}
      </p>
      <Button
        {...getRootProps()}
        unstyled
        color={undefined}
        className={clsx(
          "mt-3 flex w-full shrink-0 flex-col items-center rounded-lg border-2 border-dashed px-3 py-10",
          isDragActive
            ? "border-primary-600 dark:border-primary-500"
            : error
              ? "border-error"
              : "dark:border-dark-450 border-gray-300",
        )}
      >
        <CloudArrowUpIcon className="size-12" />
        <span
          className={clsx(
            "pointer-events-none mt-2",
            isDragActive
              ? "text-primary-600 dark:text-primary-400"
              : "dark:text-dark-200 text-gray-600",
          )}
        >
          <span className="text-primary-600 dark:text-primary-400">Browse</span>
          <span> or drop your files here</span>
        </span>
      </Button>

      <input hidden type="file" {...getInputProps()} />

      {error && (
        <span className="text-error dark:text-error-light mt-1 block text-xs">
          {error}
        </span>
      )}

      {files.length > 0 && (
        <div className="mt-4 flex flex-col space-y-4">
          {files.map((file, index) => (
            <FileItem
              key={`${file.name}-${index}`}
              handleRemove={() => onRemove(index)}
              file={file}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------
// Text editor
// ----------------------------------------------------------------------

type EditorContent = ReturnType<Quill["getContents"]>;

const TOOLS = [
  { label: "Bold", icon: BoldIcon, format: "bold", value: true },
  { label: "Italic", icon: ItalicIcon, format: "italic", value: true },
  { label: "Underline", icon: UnderlineIcon, format: "underline", value: true },
  { label: "Bullet list", icon: ListBulletIcon, format: "list", value: "bullet" },
  {
    label: "Numbered list",
    icon: NumberedListIcon,
    format: "list",
    value: "ordered",
  },
];

function DescriptionEditor({
  value,
  onChange,
}: {
  value?: EditorContent;
  onChange: (value: EditorContent | undefined) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const quillRef = useRef<Quill | null>(null);
  const [initialValue] = useState(() => value);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const element = document.createElement("div");
    container.appendChild(element);

    const quill = new Quill(element, {
      placeholder: "Enter vehicle description...",
      formats: ["bold", "italic", "underline", "list"],
    });

    if (initialValue) quill.setContents(initialValue, "silent");
    quill.root.setAttribute("aria-label", "Vehicle Description");
    quill.root.style.minHeight = "10rem";

    const handleChange = () => {
      onChange(quill.getText().trim() ? quill.getContents() : undefined);
    };

    quill.on("text-change", handleChange);
    quillRef.current = quill;

    return () => {
      quill.off("text-change", handleChange);
      quillRef.current = null;
      container.innerHTML = "";
    };
  }, [initialValue, onChange]);

  const applyFormat = (name: string, formatValue: boolean | string) => {
    const quill = quillRef.current;
    if (!quill) return;

    const range = quill.getSelection(true);
    const isActive = quill.getFormat(range)[name] === formatValue;

    quill.format(name, isActive ? false : formatValue, "user");
  };

  return (
    <div>
      <span className="input-label">Vehicle Description</span>
      <div className="dark:border-dark-450 mt-1.5 rounded-lg border border-gray-300">
        <div className="dark:border-dark-450 flex flex-wrap gap-1 border-b border-gray-300 p-2">
          {TOOLS.map((tool) => (
            <Button
              key={tool.label}
              variant="flat"
              isIcon
              className="size-8"
              aria-label={tool.label}
              title={tool.label}
              onMouseDown={(event: React.MouseEvent) => event.preventDefault()}
              onClick={() => applyFormat(tool.format, tool.value)}
            >
              <tool.icon className="size-4.5" />
            </Button>
          ))}
        </div>
        <div ref={containerRef} />
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// Page
// ----------------------------------------------------------------------

export default function CreateAuctionPage() {
  const navigate = useNavigate();
  const { setDirty, requestNavigation } = useUnsavedChanges();

  const [step, setStep] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [description, setDescription] = useState<EditorContent | undefined>();
  const [files, setFiles] = useState<FileMap>({});
  const [fileErrors, setFileErrors] = useState<FileErrors>({});
  const [auctionNo] = useState(getNextAuctionNo);

  const {
    register,
    control,
    handleSubmit,
    trigger,
    getValues,
    setValue,
    clearErrors,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: yupResolver(schema),
    defaultValues: DEFAULT_VALUES,
  });

  const values = useWatch({ control }) as FormValues;

  const company = COMPANIES.find((item) => item.id === values.companyId);
  const brands = Object.keys(CATALOG[values.category] ?? {});
  const models = CATALOG[values.category]?.[values.brand] ?? [];
  const needsExpiry =
    values.insuranceStatus === "Active" || values.insuranceStatus === "Expired";
  const inspectionOn = values.inspectionAvailable === "Yes";
  const extensionOn = values.autoExtension === "Yes";

  const yardCities = useMemo(() => {
    if (!values.yardState) return [];

    const names = City.getCitiesOfState("IN", values.yardState).map(
      (item) => item.name,
    );

    return Array.from(new Set(names)).map((name) => ({
      value: name,
      label: name,
    }));
  }, [values.yardState]);

  const hasChanges =
    isDirty ||
    Boolean(description) ||
    Object.values(files).some((list) => (list?.length ?? 0) > 0);

  useEffect(() => {
    setDirty(hasChanges);

    return () => {
      setDirty(false);
    };
  }, [hasChanges, setDirty]);

  const selectValue = (name: SelectName, value: string) => {
    setValue(name, value, { shouldDirty: true });
    clearErrors(name);
  };

  const setText = (name: keyof FormValues, value: string) => {
    setValue(name, value, { shouldDirty: true, shouldValidate: true });
  };

  const clearFields = (names: (keyof FormValues)[]) => {
    names.forEach((name) => setValue(name, "", { shouldDirty: true }));
    clearErrors(names);
  };

  const dropdownProps = (name: SelectName) => ({
    value: values[name] ?? "",
    error: errors[name]?.message,
    onChange: (value: string) => selectValue(name, value),
  });

  // File helpers
  const addFiles = (item: FileField, added: File[]) => {
    setFiles((previous) => ({
      ...previous,
      [item.key]: item.multiple
        ? [...(previous[item.key] ?? []), ...added]
        : added.slice(0, 1),
    }));
    setFileErrors((previous) => ({ ...previous, [item.key]: undefined }));
  };

  const removeFile = (key: FileKey, index: number) => {
    setFiles((previous) => ({
      ...previous,
      [key]: (previous[key] ?? []).filter((_, position) => position !== index),
    }));
  };

  const rejectFile = (key: FileKey, message: string) => {
    setFileErrors((previous) => ({ ...previous, [key]: message }));
  };

  const validateFiles = (items: FileField[]) => {
    const found: FileErrors = {};

    items.forEach((item) => {
      if (item.required && !files[item.key]?.length) {
        found[item.key] = `${item.label} is required`;
      }
    });

    setFileErrors((previous) => {
      const updated = { ...previous };
      items.forEach((item) => {
        updated[item.key] = found[item.key];
      });
      return updated;
    });

    return Object.keys(found).length === 0;
  };

  const countFiles = (items: FileField[]) =>
    items.reduce((sum, item) => sum + (files[item.key]?.length ?? 0), 0);

  // Saving (temporary list, no server)
  const saveAuction = (data: FormValues, status: AuctionStatus) => {
    const selectedCompany = COMPANIES.find((item) => item.id === data.companyId);

    const auction = addAuction({
      company: selectedCompany?.name ?? "-",
      vehicle: `${data.brand} ${data.model}`.trim() || "-",
      registrationNo: data.registrationNo
        ? data.registrationNo.toUpperCase()
        : "-",
      year: data.year || "-",
      fuelType: data.fuelType || "-",
      startingBid: data.startingBid || "-",
      startAt: data.auctionStart || "-",
      status,
    });

    toast.success(
      `${auction.auctionNo} saved as ${AUCTION_STATUS_LABELS[status]}. It is stored temporarily only.`,
    );
    setDirty(false);
    navigate("/seller/auction");
  };

  const handleValidSubmit = (data: FormValues) => {
    if (!validateFiles(IMAGE_FIELDS)) {
      setStep(IMAGE_STEP);
      return;
    }

    if (!validateFiles(DOCUMENT_FIELDS)) {
      setStep(DOCUMENT_STEP);
      return;
    }

    saveAuction(data, getPublishStatus(data.auctionStart));
  };

  const handleInvalidSubmit = (formErrors: FieldErrors<FormValues>) => {
    const errorStep = STEPS.findIndex((item) =>
      item.fields.some((field) => formErrors[field]),
    );

    if (errorStep >= 0) setStep(errorStep);
  };

  const handlePublish = async () => {
    if (isChecking) return;
    setIsChecking(true);
    await handleSubmit(handleValidSubmit, handleInvalidSubmit)();
    setIsChecking(false);
  };

  // A draft only needs a company
  const handleSaveDraft = async () => {
    if (isChecking) return;
    setIsChecking(true);

    const isValid = await trigger("companyId", { shouldFocus: true });

    if (isValid) saveAuction(getValues(), "draft");
    else setStep(0);

    setIsChecking(false);
  };

  // Next button
  const handleFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isChecking || step === LAST_STEP) return;
    setIsChecking(true);

    if (step === IMAGE_STEP) {
      if (validateFiles(IMAGE_FIELDS)) setStep(step + 1);
    } else if (step === DOCUMENT_STEP) {
      if (validateFiles(DOCUMENT_FIELDS)) setStep(step + 1);
    } else {
      const isValid = await trigger(STEPS[step].fields, { shouldFocus: true });
      if (isValid) setStep(step + 1);
    }

    setIsChecking(false);
  };

  const goToList = () => requestNavigation(() => navigate("/seller/auction"));

  // Preview content
  const publishStatus = values.auctionStart
    ? getPublishStatus(values.auctionStart)
    : "upcoming";

  const yardStateName = YARD_STATE_OPTIONS.find(
    (option) => option.value === values.yardState,
  )?.label;

  const rs = (value?: string) => (value ? `Rs ${value}` : undefined);

  const summary: { title: string; rows: [string, string | undefined][] }[] = [
    {
      title: "Company",
      rows: [
        ["Company", company?.name],
        ["Contact Person", company?.contactPerson],
        ["Contact Email", company?.contactEmail],
        ["Contact Number", company?.contactNumber],
      ],
    },
    {
      title: "Vehicle",
      rows: [
        ["Category", values.category],
        ["Brand", values.brand],
        ["Model", values.model],
        ["Year", values.year],
        ["Registration No.", values.registrationNo],
        ["Registration State", values.registrationState],
        ["Chassis No.", values.chassisNo],
        ["Engine No.", values.engineNo],
      ],
    },
    {
      title: "Specifications",
      rows: [
        ["Fuel Type", values.fuelType],
        ["Transmission", values.transmission],
        ["Ownership", values.ownership],
        ["KM Driven", values.kmDriven],
        ["Condition", values.vehicleCondition],
        ["Insurance", values.insuranceStatus],
      ],
    },
    {
      title: "Location & Inspection",
      rows: [
        ["Yard", values.yardName],
        ["City", values.yardCity],
        ["State", yardStateName],
        ["Inspection", values.inspectionAvailable],
        [
          "Inspection Dates",
          inspectionOn
            ? `${values.inspectionStartDate} to ${values.inspectionEndDate}, ${values.inspectionFrom} - ${values.inspectionTo}`
            : undefined,
        ],
      ],
    },
    {
      title: "Images and Documents",
      rows: [
        ["Images", `${countFiles(IMAGE_FIELDS)} file(s)`],
        ["Documents", `${countFiles(DOCUMENT_FIELDS)} file(s)`],
      ],
    },
    {
      title: "Pricing",
      rows: [
        ["Starting Bid", rs(values.startingBid)],
        ["Reserve Price", rs(values.reservePrice)],
        ["Bid Increment", rs(values.bidIncrement)],
        ["Security Deposit (EMD)", rs(values.securityDeposit)],
        ["Buyer Fee", rs(values.buyerFee)],
        ["GST", values.gstRate ? `${values.gstRate}%` : undefined],
        ["Payment Deadline", values.paymentDeadline],
      ],
    },
    {
      title: "Schedule",
      rows: [
        ["Auction Type", values.auctionType],
        ["Start", values.auctionStart],
        ["End", values.auctionEnd],
        ["Auto Extension", values.autoExtension],
        [
          "Extension",
          extensionOn
            ? `${values.extensionMinutes} min, max ${values.maxExtensions}`
            : undefined,
        ],
      ],
    },
  ];

  const CurrentIcon = STEPS[step].icon;

  return (
    <Page title="New Auction Create">
      <div className="transition-content w-full px-(--margin-x) pb-8">
        <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between lg:py-6">
          <h2 className="dark:text-dark-50 text-xl font-medium text-gray-800 lg:text-2xl">
            New Auction Create
          </h2>
          <Button
            variant="outlined"
            className="w-full sm:w-auto"
            onClick={goToList}
          >
            Auction List
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Stepper */}
          <ol className="flex flex-wrap gap-2 lg:col-span-3 lg:flex-col lg:flex-nowrap lg:gap-6">
            {STEPS.map((item, index) => {
              const StepIcon = index < step ? CheckIcon : item.icon;

              return (
                <li key={item.title} className="flex items-center gap-4">
                  <span
                    aria-current={index === step ? "step" : undefined}
                    title={item.title}
                    className={clsx(
                      "flex size-9 shrink-0 items-center justify-center rounded-full lg:size-12",
                      index < step
                        ? "bg-primary-600 text-white"
                        : index === step
                          ? "border-primary-600 text-primary-600 dark:text-primary-400 border-2"
                          : "dark:bg-dark-600 dark:text-dark-200 bg-gray-200 text-gray-600",
                    )}
                  >
                    <StepIcon className="size-5" />
                  </span>
                  <div className="hidden lg:block">
                    <p className="text-xs text-gray-500">Step {index + 1}</p>
                    <p
                      className={clsx(
                        "font-medium",
                        index === step
                          ? "text-primary-600 dark:text-primary-400"
                          : "dark:text-dark-100 text-gray-800",
                      )}
                    >
                      {item.title}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Form */}
          <Card className="lg:col-span-9">
            <div className="dark:border-dark-500 flex items-center gap-3 border-b border-gray-200 p-4">
              <CurrentIcon className="text-primary-600 dark:text-primary-400 size-6 shrink-0" />
              <div>
                <p className="text-xs text-gray-500 lg:hidden">
                  Step {step + 1} of {STEPS.length}
                </p>
                <h3 className="dark:text-dark-100 text-lg font-medium text-gray-800">
                  {STEPS[step].title}
                </h3>
              </div>
            </div>

            <form noValidate onSubmit={handleFormSubmit} className="p-4 sm:p-5">
              {/* Step 1: Company Details */}
              {step === 0 && (
                <div key="company" className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <Dropdown
                      label="Company"
                      options={COMPANIES.map((item) => ({
                        value: item.id,
                        label: item.name,
                      }))}
                      {...dropdownProps("companyId")}
                    />
                  </div>
                  {[
                    { label: "Company ID", value: company?.id },
                    { label: "Company Code", value: company?.code },
                    { label: "Company Name", value: company?.name },
                    { label: "Contact Person", value: company?.contactPerson },
                    { label: "Contact Email", value: company?.contactEmail },
                    { label: "Contact Number", value: company?.contactNumber },
                  ].map((item) => (
                    <Input
                      key={item.label}
                      label={item.label}
                      value={item.value ?? ""}
                      placeholder="Auto fill"
                      readOnly
                    />
                  ))}
                </div>
              )}

              {/* Step 2: Vehicle Information */}
              {step === 1 && (
                <div key="vehicle" className="grid grid-cols-1 gap-4 md:grid-cols-2">

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Category" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={toOptions(Object.keys(CATALOG))}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Category"
                        value={
                          toOptions(Object.keys(CATALOG)).find(
                            (item) => item.value === values.category,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          const value = item?.value ?? "";

                          if (value === values.category) return;

                          selectValue("category", value);
                          selectValue("brand", "");
                          selectValue("model", "");
                        }}
                        error={errors.category?.message}
                      />
                    </div>
                  </div>

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Brand" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={toOptions(brands)}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Brand"
                        disabled={!values.category}
                        value={
                          toOptions(brands).find(
                            (item) => item.value === values.brand,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          const value = item?.value ?? "";

                          if (value === values.brand) return;

                          selectValue("brand", value);
                          selectValue("model", "");
                        }}
                        error={errors.brand?.message}
                      />
                    </div>
                  </div>

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Model" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={toOptions(models)}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Model"
                        disabled={!values.brand}
                        value={
                          toOptions(models).find(
                            (item) => item.value === values.model,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          selectValue("model", item?.value ?? "");
                        }}
                        error={errors.model?.message}
                      />
                    </div>
                  </div>

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Manufacturing Year" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={toOptions(YEARS)}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Manufacturing Year"
                        value={
                          toOptions(YEARS).find(
                            (item) => item.value === values.year,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          selectValue("year", item?.value ?? "");
                        }}
                        error={errors.year?.message}
                      />
                    </div>
                  </div>
                  <Input
                    label={<RequiredLabel text="Registration Number" />}
                    placeholder="Enter Registration Number"
                    maxLength={15}
                    {...register("registrationNo")}
                    error={errors.registrationNo?.message}
                  />

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Registration State" />
                    </span>
                    <div className="mt-1.5">
                      <Combobox
                        data={STATE_OPTIONS}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Registration State"
                        value={
                          STATE_OPTIONS.find(
                            (item) => item.value === values.registrationState,
                          ) ?? null
                        }
                        onChange={(item: (typeof STATE_OPTIONS)[number] | null) =>
                          selectValue("registrationState", item?.value ?? "")
                        }
                        error={errors.registrationState?.message}
                      />
                    </div>
                  </div>
                  <Input
                    label={<RequiredLabel text="RTO Code" />}
                    placeholder="Enter RTO Code"
                    maxLength={8}
                    {...register("rtoCode")}
                    error={errors.rtoCode?.message}
                  />
                  <Input
                    label={<RequiredLabel text="Chassis Number" />}
                    placeholder="Enter Chassis Number"
                    maxLength={25}
                    {...register("chassisNo")}
                    error={errors.chassisNo?.message}
                  />
                  <Input
                    label={<RequiredLabel text="Engine Number" />}
                    placeholder="Enter Engine Number"
                    maxLength={25}
                    {...register("engineNo")}
                    error={errors.engineNo?.message}
                  />
                </div>
              )}

              {/* Step 3: Vehicle Specifications */}
              {step === 2 && (
                <div key="specs" className="grid grid-cols-1 gap-4 md:grid-cols-2">

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Fuel Type" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={toOptions(FUEL_TYPES)}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Fuel Type"
                        value={
                          toOptions(FUEL_TYPES).find(
                            (item) => item.value === values.fuelType,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          selectValue("fuelType", item?.value ?? "");
                        }}
                        error={errors.fuelType?.message}
                      />
                    </div>
                  </div>

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Transmission" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={toOptions(TRANSMISSIONS)}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Transmission"
                        value={
                          toOptions(TRANSMISSIONS).find(
                            (item) => item.value === values.transmission,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          selectValue("transmission", item?.value ?? "");
                        }}
                        error={errors.transmission?.message}
                      />
                    </div>
                  </div>

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Ownership" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={toOptions(OWNERSHIPS)}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Ownership"
                        value={
                          toOptions(OWNERSHIPS).find(
                            (item) => item.value === values.ownership,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          selectValue("ownership", item?.value ?? "");
                        }}
                        error={errors.ownership?.message}
                      />
                    </div>
                  </div>
                  <Input
                    label={<RequiredLabel text="KM Driven" />}
                    inputMode="numeric"
                    placeholder="Enter KM Driven"
                    maxLength={7}
                    {...register("kmDriven")}
                    error={errors.kmDriven?.message}
                  />
                  <Input
                    label={<RequiredLabel text="Vehicle Color" />}
                    placeholder="Pick or type #FF0000"
                    maxLength={7}
                    {...register("vehicleColor")}
                    error={errors.vehicleColor?.message}
                    suffix={
                      <input
                        type="color"
                        aria-label="Pick vehicle color"
                        className="size-6 cursor-pointer"
                        value={
                          /^#[0-9A-F]{6}$/i.test(values.vehicleColor ?? "")
                            ? values.vehicleColor
                            : "#ffffff"
                        }
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                          setText("vehicleColor", event.target.value)
                        }
                      />
                    }
                  />
                  <Input
                    label="Engine Capacity (CC)"
                    inputMode="numeric"
                    placeholder="Enter Engine Capacity"
                    maxLength={5}
                    {...register("engineCapacity")}
                    error={errors.engineCapacity?.message}
                  />

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Vehicle Condition" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={toOptions(VEHICLE_CONDITIONS)}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Vehicle Condition"
                        value={
                          toOptions(VEHICLE_CONDITIONS).find(
                            (item) => item.value === values.vehicleCondition,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          selectValue("vehicleCondition", item?.value ?? "");
                        }}
                        error={errors.vehicleCondition?.message}
                      />
                    </div>
                  </div>

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Insurance Status" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={toOptions(INSURANCE_STATUSES)}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Insurance Status"
                        value={
                          toOptions(INSURANCE_STATUSES).find(
                            (item) => item.value === values.insuranceStatus,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          const value = item?.value ?? "";

                          selectValue("insuranceStatus", value);

                          if (value === "No Insurance") {
                            setValue("insuranceExpiry", "");
                          }

                          clearErrors("insuranceExpiry");
                        }}
                        error={errors.insuranceStatus?.message}
                      />
                    </div>
                  </div>
                  <DateField
                    label="Insurance Expiry Date"
                    required={needsExpiry}
                    value={values.insuranceExpiry ?? ""}
                    disabled={values.insuranceStatus === "No Insurance"}
                    onChange={(value) => setText("insuranceExpiry", value)}
                    error={errors.insuranceExpiry?.message}
                  />

                  <div className="input-root">
                    <span className="input-label">
                      Battery Condition
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={toOptions(BATTERY_CONDITIONS)}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Battery Condition"
                        value={
                          toOptions(BATTERY_CONDITIONS).find(
                            (item) => item.value === values.batteryCondition,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          selectValue("batteryCondition", item?.value ?? "");
                        }}
                        error={errors.batteryCondition?.message}
                      />
                    </div>
                  </div>

                  <div className="input-root">
                    <span className="input-label">
                      Tyre Condition
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={toOptions(TYRE_CONDITIONS)}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Tyre Condition"
                        value={
                          toOptions(TYRE_CONDITIONS).find(
                            (item) => item.value === values.tyreCondition,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          selectValue("tyreCondition", item?.value ?? "");
                        }}
                        error={errors.tyreCondition?.message}
                      />
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <DescriptionEditor
                      value={description}
                      onChange={setDescription}
                    />
                  </div>
                </div>
              )}

              {/* Step 4: Location & Inspection */}
              {step === 3 && (
                <div key="location" className="grid grid-cols-1 gap-4 md:grid-cols-2">

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Yard State" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={YARD_STATE_OPTIONS}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Yard State"
                        value={
                          YARD_STATE_OPTIONS.find(
                            (item) => item.value === values.yardState,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          const value = item?.value ?? "";

                          if (value === values.yardState) return;

                          selectValue("yardState", value);
                          selectValue("yardCity", "");
                        }}
                        error={errors.yardState?.message}
                      />
                    </div>
                  </div>

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Yard City" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={yardCities}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Yard City"
                        disabled={!values.yardState}
                        value={
                          yardCities.find(
                            (item: { label: string; value: string }) =>
                              item.value === values.yardCity,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          selectValue("yardCity", item?.value ?? "");
                        }}
                        error={errors.yardCity?.message}
                      />
                    </div>
                  </div>
                  <Input
                    label={<RequiredLabel text="Yard Name" />}
                    placeholder="Enter Yard Name"
                    {...register("yardName")}
                    error={errors.yardName?.message}
                  />
                  <Input
                    label={<RequiredLabel text="Yard Contact Person" />}
                    placeholder="Enter Yard Contact Person"
                    {...register("yardContactPerson")}
                    error={errors.yardContactPerson?.message}
                  />
                  <div className="md:col-span-2">
                    <Textarea
                      label={<RequiredLabel text="Yard Address" />}
                      placeholder="Enter Yard Address"
                      rows={3}
                      {...register("yardAddress")}
                      error={errors.yardAddress?.message}
                    />
                  </div>
                  <Input
                    label={<RequiredLabel text="Yard Contact Number" />}
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="Enter Contact Number"
                    {...register("yardContactNumber")}
                    error={errors.yardContactNumber?.message}
                  />

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Inspection Available" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={toOptions(YES_NO)}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Inspection Availability"
                        value={
                          toOptions(YES_NO).find(
                            (item) => item.value === values.inspectionAvailable,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          const value = item?.value ?? "";

                          selectValue("inspectionAvailable", value);

                          if (value !== "Yes") {
                            clearFields([
                              "inspectionStartDate",
                              "inspectionEndDate",
                              "inspectionFrom",
                              "inspectionTo",
                            ]);
                          }
                        }}
                        error={errors.inspectionAvailable?.message}
                      />
                    </div>
                  </div>
                  <DateField
                    label="Inspection Start Date"
                    required={inspectionOn}
                    value={values.inspectionStartDate ?? ""}
                    disabled={!inspectionOn}
                    onChange={(value) => setText("inspectionStartDate", value)}
                    error={errors.inspectionStartDate?.message}
                  />
                  <DateField
                    label="Inspection End Date"
                    required={inspectionOn}
                    value={values.inspectionEndDate ?? ""}
                    disabled={!inspectionOn}
                    onChange={(value) => setText("inspectionEndDate", value)}
                    error={errors.inspectionEndDate?.message}
                  />
                  {/* <div className="grid grid-cols-2 gap-4">
                    <Input
                      label={
                        inspectionOn ? (
                          <RequiredLabel text="Timing From" />
                        ) : (
                          "Timing From"
                        )
                      }
                      type="time"
                      disabled={!inspectionOn}
                      className="dark:[color-scheme:dark]"
                      {...register("inspectionFrom")}
                      error={errors.inspectionFrom?.message}
                    />
                    <Input
                      label={
                        inspectionOn ? (
                          <RequiredLabel text="Timing To" />
                        ) : (
                          "Timing To"
                        )
                      }
                      type="time"
                      disabled={!inspectionOn}
                      className="dark:[color-scheme:dark]"
                      {...register("inspectionTo")}
                      error={errors.inspectionTo?.message}
                    />
                  </div> */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="input-label">
                        {inspectionOn ? <RequiredLabel text="Timing From" /> : "Timing "}
                      </label>
                      <DatePicker
                        options={{
                          enableTime: true,
                          noCalendar: true,
                        }}
                        placeholder="Choose time..."
                        disabled={!inspectionOn}
                      />
                    </div>

                    <div>
                      <label className="input-label">
                        {inspectionOn ? <RequiredLabel text="Timing To" /> : "Timing To"}
                      </label> 
                       <DatePicker
                        options={{
                          enableTime: true,
                          noCalendar: true,
                        }}
                        placeholder="Choose time..."
                        disabled={!inspectionOn}
                      />
                    </div>
                  </div>
                </div>
              )} 

              {/* Step 5: Vehicle Images */}
              {step === IMAGE_STEP && (
                <div key="images" className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {IMAGE_FIELDS.map((item) => (
                    <FileDropzone
                      key={item.key}
                      label={
                        item.required ? (
                          <RequiredLabel text={item.label} />
                        ) : (
                          item.label
                        )
                      }
                      accept={IMAGE_TYPES}
                      formats="PNG, JPG"
                      multiple={item.multiple}
                      files={files[item.key] ?? []}
                      error={fileErrors[item.key]}
                      onAdd={(added) => addFiles(item, added)}
                      onRemove={(index) => removeFile(item.key, index)}
                      onReject={(message) => rejectFile(item.key, message)}
                    />
                  ))}
                </div>
              )}

              {/* Step 6: Vehicle Documents */}
              {step === DOCUMENT_STEP && (
                <div key="documents" className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {DOCUMENT_FIELDS.map((item) => (
                    <FileDropzone
                      key={item.key}
                      label={
                        item.required ? (
                          <RequiredLabel text={item.label} />
                        ) : (
                          item.label
                        )
                      }
                      accept={DOCUMENT_TYPES}
                      formats="PDF, PNG, JPG"
                      multiple={item.multiple}
                      files={files[item.key] ?? []}
                      error={fileErrors[item.key]}
                      onAdd={(added) => addFiles(item, added)}
                      onRemove={(index) => removeFile(item.key, index)}
                      onReject={(message) => rejectFile(item.key, message)}
                    />
                  ))}
                </div>
              )}

              {/* Step 7: Auction Pricing */}
              {step === 6 && (
                <div key="pricing" className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Input
                    label={<RequiredLabel text="Starting Bid Amount" />}
                    inputMode="decimal"
                    placeholder="Enter Starting Bid Amount"
                    
                    {...register("startingBid")}
                    error={errors.startingBid?.message}
                  />
                  <Input
                    label="Reserve Price"
                    inputMode="decimal"
                    placeholder="Enter Reserve Price"
                    
                    {...register("reservePrice")}
                    error={errors.reservePrice?.message}
                  />
                  <Input
                    label={<RequiredLabel text="Bid Increment Amount" />}
                    inputMode="decimal"
                    placeholder="Enter Bid Increment Amount"
                   
                    {...register("bidIncrement")}
                    error={errors.bidIncrement?.message}
                  />
                  <Input
                    label={<RequiredLabel text="Security Deposit (EMD)" />}
                    inputMode="decimal"
                    placeholder="Enter Security Deposit"
                    
                    {...register("securityDeposit")}
                    error={errors.securityDeposit?.message}
                  />
                  <Input
                    label={<RequiredLabel text="Buyer Fee" />}
                    inputMode="decimal"
                    placeholder="Enter Buyer Fee"
                    
                    {...register("buyerFee")}
                    error={errors.buyerFee?.message}
                  />

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Applicable GST" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={GST_OPTIONS}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Applicable GST"
                        value={
                          GST_OPTIONS.find(
                            (item) => item.value === values.gstRate,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          selectValue("gstRate", item?.value ?? "");
                        }}
                        error={errors.gstRate?.message}
                      />
                    </div>
                  </div>

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Payment Deadline" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={toOptions(PAYMENT_DEADLINES)}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Payment Deadline"
                        value={
                          toOptions(PAYMENT_DEADLINES).find(
                            (item) => item.value === values.paymentDeadline,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          selectValue("paymentDeadline", item?.value ?? "");
                        }}
                        error={errors.paymentDeadline?.message}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 8: Auction Schedule */}
              {step === 7 && (
                <div key="schedule" className="grid grid-cols-1 gap-4 md:grid-cols-2">

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Auction Type" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={toOptions(AUCTION_TYPES)}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Auction Type"
                        value={
                          toOptions(AUCTION_TYPES).find(
                            (item) => item.value === values.auctionType,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          selectValue("auctionType", item?.value ?? "");
                        }}
                        error={errors.auctionType?.message}
                      />
                    </div>
                  </div>

                  <div className="input-root">
                    <span className="input-label">
                      <RequiredLabel text="Auto Extension" />
                    </span>

                    <div className="mt-1.5">
                      <Combobox
                        data={toOptions(YES_NO)}
                        displayField="label"
                        searchFields={["label"]}
                        placeholder="Select Auto Extension"
                        value={
                          toOptions(YES_NO).find(
                            (item) => item.value === values.autoExtension,
                          ) ?? null
                        }
                        onChange={(item: { label: string; value: string } | null) => {
                          const value = item?.value ?? "";

                          selectValue("autoExtension", value);

                          if (value !== "Yes") {
                            clearFields(["extensionMinutes", "maxExtensions"]);
                          }
                        }}
                        error={errors.autoExtension?.message}
                      />
                    </div>
                  </div>
                  <DateField
                    label="Auction Start Date/Time"
                    required
                    withTime
                    value={values.auctionStart ?? ""}
                    onChange={(value) => setText("auctionStart", value)}
                    error={errors.auctionStart?.message}
                  />
                  <DateField
                    label="Auction End Date/Time"
                    required
                    withTime
                    value={values.auctionEnd ?? ""}
                    onChange={(value) => setText("auctionEnd", value)}
                    error={errors.auctionEnd?.message}
                  />
                  <Input
                    label={
                      extensionOn ? (
                        <RequiredLabel text="Extension Duration (Minutes)" />
                      ) : (
                        "Extension Duration (Minutes)"
                      )
                    }
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="Enter Minutes"
                    disabled={!extensionOn}
                    {...register("extensionMinutes")}
                    error={errors.extensionMinutes?.message}
                  />
                  <Input
                    label={
                      extensionOn ? (
                        <RequiredLabel text="Maximum Extensions" />
                      ) : (
                        "Maximum Extensions"
                      )
                    }
                    inputMode="numeric"
                    maxLength={2}
                    placeholder="Enter Maximum Extensions"
                    disabled={!extensionOn}
                    {...register("maxExtensions")}
                    error={errors.maxExtensions?.message}
                  />
                  <div className="md:col-span-2">
                    <Textarea
                      label={<RequiredLabel text="Auction Terms & Conditions" />}
                      placeholder="Enter Terms & Conditions"
                      rows={5}
                      {...register("terms")}
                      error={errors.terms?.message}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <FileDropzone
                      label={TERMS_FILE.label}
                      accept={TERMS_TYPES}
                      formats="PDF, DOC, DOCX"
                      multiple={false}
                      files={files[TERMS_FILE.key] ?? []}
                      error={fileErrors[TERMS_FILE.key]}
                      onAdd={(added) => addFiles(TERMS_FILE, added)}
                      onRemove={(index) => removeFile(TERMS_FILE.key, index)}
                      onReject={(message) => rejectFile(TERMS_FILE.key, message)}
                    />
                  </div>
                </div>
              )}

              {/* Step 9: Final Fields, Preview and Publish */}
              {step === LAST_STEP && (
                <div key="final" className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Input
                      label="Auction ID"
                      value={auctionNo}
                      description="Auto generated (temporary)"
                      readOnly
                    />
                    <Input
                      label="Auction Status"
                      value={AUCTION_STATUS_LABELS[publishStatus]}
                      description="Saved as Draft with Save Draft. Upcoming or Live when published."
                      readOnly
                    />
                  </div>

                  {showPreview && (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {summary.map((section) => (
                        <div
                          key={section.title}
                          className="dark:border-dark-500 rounded-lg border border-gray-200 p-4"
                        >
                          <h4 className="dark:text-dark-100 mb-3 font-medium text-gray-800">
                            {section.title}
                          </h4>
                          <dl className="space-y-1.5 text-sm">
                            {section.rows.map(([label, value]) => (
                              <div
                                key={label}
                                className="flex justify-between gap-4"
                              >
                                <dt className="dark:text-dark-300 text-gray-500">
                                  {label}
                                </dt>
                                <dd className="dark:text-dark-100 text-right font-medium text-gray-800">
                                  {value || "-"}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Buttons */}
              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:flex-wrap sm:justify-end">
                <Button className="sm:min-w-28" onClick={goToList}>
                  Cancel
                </Button>
                {step > 0 && (
                  <Button className="sm:min-w-28" onClick={() => setStep(step - 1)}>
                    Back
                  </Button>
                )}
                {step === LAST_STEP ? (
                  <>
                    <Button
                      variant="outlined"
                      className="sm:min-w-28"
                      onClick={() => setShowPreview((value) => !value)}
                    >
                      {showPreview ? "Hide Preview" : "Preview"}
                    </Button>
                    <Button
                      variant="outlined"
                      className="sm:min-w-28"
                      disabled={isChecking}
                      onClick={handleSaveDraft}
                    >
                      Save Draft
                    </Button>
                    <Button
                      color="primary"
                      className="sm:min-w-28"
                      disabled={isChecking}
                      onClick={handlePublish}
                    >
                      Publish Auction
                    </Button>
                  </>
                ) : (
                  <Button
                    type="submit"
                    color="primary"
                    className="sm:min-w-28"
                    disabled={isChecking}
                  >
                    Next
                  </Button>
                )}
              </div>
            </form>
          </Card>
        </div>
      </div>
    </Page>
  );
}
