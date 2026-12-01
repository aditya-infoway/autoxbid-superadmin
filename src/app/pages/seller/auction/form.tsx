// Import Dependencies
import { Fragment, useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useNavigate } from "react-router";
import { useForm, useWatch } from "react-hook-form";
import type { FieldErrors } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Quill from "quill";
import "quill/dist/quill.core.css";
import { State } from "country-state-city";

import {
  Menu,
  MenuButton,
  MenuItem,
  MenuItems,
  Transition,
} from "@headlessui/react";
import {
  BoldIcon,
  BuildingOffice2Icon,
  CheckIcon,
  ChevronDownIcon,
  Cog6ToothIcon,
  ItalicIcon,
  ListBulletIcon,
  NumberedListIcon,
  TruckIcon,
  UnderlineIcon,
} from "@heroicons/react/24/outline";
import clsx from "clsx";
import { toast } from "sonner";

// Local Imports
import { Page } from "@/components/shared/Page";
import { Button, Card, Input } from "@/components/ui";
import { useUnsavedChanges } from "@/app/contexts/unsavedChanges/context";
import {
  addAuction,
  BATTERY_CONDITIONS,
  CATALOG,
  COMPANIES,
  FUEL_TYPES,
  INSURANCE_STATUSES,
  OWNERSHIPS,
  TRANSMISSIONS,
  TYRE_CONDITIONS,
  VEHICLE_CONDITIONS,
  YEARS,
} from "./auctionData";

// import { DatePicker } from "@/components/shared/form/Datepicker";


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
  | "tyreCondition";

const requiredText = (label: string) =>
  yup.string().trim().required(`${label} is required`);

const optionalText = () => yup.string().trim().defined();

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
};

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
];

const toOptions = (values: string[]) =>
  values.map((value) => ({ value, label: value }));

const STATE_OPTIONS = State.getStatesOfCountry("IN").map((item) => ({
  value: item.name,
  label: item.name,
}));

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
  const [description, setDescription] = useState<EditorContent | undefined>();

  const {
    register,
    control,
    handleSubmit,
    trigger,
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
    values.insuranceStatus === "Active" ||
    values.insuranceStatus === "Expired";

  const hasChanges = isDirty || Boolean(description);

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

  const dropdownProps = (name: SelectName) => ({
    value: values[name] ?? "",
    error: errors[name]?.message,
    onChange: (value: string) => selectValue(name, value),
  });

  const handleValidSubmit = (data: FormValues) => {
    const selectedCompany = COMPANIES.find((item) => item.id === data.companyId);

    const auction = addAuction({
      company: selectedCompany?.name ?? "",
      vehicle: `${data.brand} ${data.model}`,
      registrationNo: data.registrationNo.toUpperCase(),
      year: data.year,
      fuelType: data.fuelType,
    });

    toast.success(`${auction.auctionNo} added temporarily.`);
    setDirty(false);
    navigate("/seller/auction");
  };

  const handleInvalidSubmit = (formErrors: FieldErrors<FormValues>) => {
    const errorStep = STEPS.findIndex((item) =>
      item.fields.some((field) => formErrors[field]),
    );

    if (errorStep >= 0) setStep(errorStep);
  };

  const handleFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isChecking) return;
    setIsChecking(true);

    if (step === STEPS.length - 1) {
      await handleSubmit(handleValidSubmit, handleInvalidSubmit)();
    } else {
      const isValid = await trigger(STEPS[step].fields, { shouldFocus: true });
      if (isValid) setStep(step + 1);
    }

    setIsChecking(false);
  };

  const goToList = () => requestNavigation(() => navigate("/seller/auction"));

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
          <ol className="flex justify-between gap-2 lg:col-span-3 lg:flex-col lg:justify-start lg:gap-6">
            {STEPS.map((item, index) => {
              const StepIcon = index < step ? CheckIcon : item.icon;

              return (
                <li key={item.title} className="flex items-center gap-4">
                  <span
                    aria-current={index === step ? "step" : undefined}
                    className={clsx(
                      "flex size-10 shrink-0 items-center justify-center rounded-full lg:size-12",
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

              {step === 1 && (
                <div key="vehicle" className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Dropdown
                    label="Category"
                    options={toOptions(Object.keys(CATALOG))}
                    {...dropdownProps("category")}
                    onChange={(value) => {
                      if (value === values.category) return;
                      selectValue("category", value);
                      selectValue("brand", "");
                      selectValue("model", "");
                    }}
                  />
                  <Dropdown
                    label="Brand"
                    options={toOptions(brands)}
                    disabled={!values.category}
                    {...dropdownProps("brand")}
                    onChange={(value) => {
                      if (value === values.brand) return;
                      selectValue("brand", value);
                      selectValue("model", "");
                    }}
                  />
                  <Dropdown
                    label="Model"
                    options={toOptions(models)}
                    disabled={!values.brand}
                    {...dropdownProps("model")}
                  />
                  <Dropdown
                    label="Manufacturing Year"
                    options={toOptions(YEARS)}
                    {...dropdownProps("year")}
                  />
                  <Input
                    label={<RequiredLabel text="Registration Number" />}
                    placeholder="Enter Registration Number"
                    maxLength={15}
                    {...register("registrationNo")}
                    error={errors.registrationNo?.message}
                  />
                  <Dropdown
                    label="Registration State"
                    options={STATE_OPTIONS}
                    {...dropdownProps("registrationState")}
                  />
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

              {step === 2 && (
                <div key="specs" className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Dropdown
                    label="Fuel Type"
                    options={toOptions(FUEL_TYPES)}
                    {...dropdownProps("fuelType")}
                  />
                  <Dropdown
                    label="Transmission"
                    options={toOptions(TRANSMISSIONS)}
                    {...dropdownProps("transmission")}
                  />
                  <Dropdown
                    label="Ownership"
                    options={toOptions(OWNERSHIPS)}
                    {...dropdownProps("ownership")}
                  />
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
                          setValue("vehicleColor", event.target.value, {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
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
                  <Dropdown
                    label="Vehicle Condition"
                    options={toOptions(VEHICLE_CONDITIONS)}
                    {...dropdownProps("vehicleCondition")}
                  />
                  <Dropdown
                    label="Insurance Status"
                    options={toOptions(INSURANCE_STATUSES)}
                    {...dropdownProps("insuranceStatus")}
                    onChange={(value) => {
                      selectValue("insuranceStatus", value);
                      if (value === "No Insurance") {
                        setValue("insuranceExpiry", "");
                      }
                      clearErrors("insuranceExpiry");
                    }}
                  />
                  <Input
                    label={
                      needsExpiry ? (
                        <RequiredLabel text="Insurance Expiry Date" />
                      ) : (
                        "Insurance Expiry Date"
                      )
                    }
                    type="date"
                    className="dark:[color-scheme:dark]"
                    disabled={values.insuranceStatus === "No Insurance"}
                    {...register("insuranceExpiry")}
                    error={errors.insuranceExpiry?.message}
                  />
                  <Dropdown
                    label="Battery Condition"
                    required={false}
                    options={toOptions(BATTERY_CONDITIONS)}
                    {...dropdownProps("batteryCondition")}
                  />
                  <Dropdown
                    label="Tyre Condition"
                    required={false}
                    options={toOptions(TYRE_CONDITIONS)}
                    {...dropdownProps("tyreCondition")}
                  />
                  <div className="md:col-span-2">
                    <DescriptionEditor
                      value={description}
                      onChange={setDescription}
                    />
                  </div>
                </div>
              )}

              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button
                  className="sm:min-w-28"
                  onClick={step === 0 ? goToList : () => setStep(step - 1)}
                >
                  {step === 0 ? "Cancel" : "Back"}
                </Button>
                <Button
                  type="submit"
                  color="primary"
                  className="sm:min-w-28"
                  disabled={isChecking}
                >
                  {step === STEPS.length - 1 ? "Create Auction" : "Next"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </Page>
  );
}