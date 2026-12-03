// Import Dependencies
import { Fragment, useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useForm, useWatch } from "react-hook-form";
import type { FieldErrors } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useDropzone } from "react-dropzone";
import type { Accept, FileRejection } from "react-dropzone";
import { City, Country, State } from "country-state-city";
import {
  Menu,
  MenuButton,
  MenuItem,
  MenuItems,
  Transition,
} from "@headlessui/react";
import {
  BuildingOffice2Icon,
  CheckIcon,
  ChevronDownIcon,
  DocumentTextIcon,
  EyeIcon,
  EyeSlashIcon,
  LockClosedIcon,
  MapPinIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import { CloudArrowUpIcon } from "@heroicons/react/24/solid";
import clsx from "clsx";
import { toast } from "sonner";

// Local Imports
import { Page } from "@/components/shared/Page";
import { Button, Card, Input, Textarea } from "@/components/ui";
import { FileItem } from "@/components/shared/form/FileItem";
import { useUnsavedChanges } from "@/app/contexts/unsavedChanges/context";
import {
  Post,
  Get,
  Put,
  getImageUrl,
  toasterrormsg,
  toastsuccessmsg,
} from "@/ApiHelper";
import { getCompanyId } from "./shared/company";

// ----------------------------------------------------------------------
// Types and validation (unchanged from your original)
// ----------------------------------------------------------------------

interface FormValues {
  companyName: string;
  companyType: string;
  cinNumber: string;
  panNumber: string;
  gstNumber: string;
  companyEmail: string;
  companyMobile: string;
  website: string;
  contactName: string;
  designation: string;
  contactMobile: string;
  contactEmail: string;
  alternateMobile: string;
  address: string;
  country: string;
  state: string;
  city: string;
  pinCode: string;
  loginEmail: string;
  password: string;
  confirmPassword: string;
}

const MOBILE_REGEX = /^[6-9]\d{9}$/;
const PAN_REGEX = /^[A-Z]{5}\d{4}[A-Z]$/i;
const CIN_REGEX = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/i;
const GST_REGEX = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i;
const WEBSITE_REGEX = /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i;

const requiredText = (label: string) =>
  yup.string().trim().required(`${label} is required`);

const optionalText = () => yup.string().trim().defined();

const email = (label: string) =>
  requiredText(label).email("Enter a valid email address");

const mobile = (label: string) =>
  requiredText(label).matches(
    MOBILE_REGEX,
    "Enter a valid 10-digit mobile number",
  );

const schema: yup.ObjectSchema<FormValues> = yup.object({
  companyName: requiredText("Company Name"),
  companyType: requiredText("Company Type"),
  cinNumber: optionalText().test(
    "cin",
    "Enter a valid 21-character CIN",
    (value) => !value || CIN_REGEX.test(value),
  ),
  panNumber: requiredText("PAN Number").matches(
    PAN_REGEX,
    "Enter a valid PAN, for example ABCDE1234F",
  ),
  gstNumber: optionalText()
    .test(
      "gst-format",
      "Enter a valid 15-character GSTIN",
      (value) => !value || GST_REGEX.test(value),
    )
    .test("gst-pan", "GSTIN does not match the PAN Number", function (value) {
      if (!value || !GST_REGEX.test(value)) return true;
      return (
        value.slice(2, 12).toUpperCase() ===
        String(this.parent.panNumber).trim().toUpperCase()
      );
    }),
  companyEmail: email("Company Email"),
  companyMobile: mobile("Company Mobile No."),
  website: optionalText().test(
    "website",
    "Enter a valid website",
    (value) => !value || WEBSITE_REGEX.test(value),
  ),
  contactName: requiredText("Contact Person Name"),
  designation: requiredText("Designation"),
  contactMobile: mobile("Mobile No."),
  contactEmail: email("Email Address"),
  alternateMobile: optionalText().test(
    "alternate-mobile",
    "Enter a valid 10-digit mobile number",
    (value) => !value || MOBILE_REGEX.test(value),
  ),
  address: requiredText("Address"),
  country: requiredText("Country"),
  state: requiredText("State"),
  city: requiredText("City"),
  pinCode: requiredText("PIN Code").test(
    "pin",
    "Enter a valid PIN or postal code",
    function (value) {
      return this.parent.country === "IN"
        ? /^[1-9]\d{5}$/.test(value)
        : /^[A-Z0-9 -]{3,10}$/i.test(value);
    },
  ),
  loginEmail: email("Mail ID"),
  password: yup
    .string()
    .required("New Password is required")
    .min(8, "Password must be at least 8 characters"),
  confirmPassword: yup
    .string()
    .required("Confirm Password is required")
    .oneOf([yup.ref("password")], "Passwords do not match"),
});

const DEFAULT_VALUES: FormValues = {
  companyName: "",
  companyType: "",
  cinNumber: "",
  panNumber: "",
  gstNumber: "",
  companyEmail: "",
  companyMobile: "",
  website: "",
  contactName: "",
  designation: "",
  contactMobile: "",
  contactEmail: "",
  alternateMobile: "",
  address: "",
  country: "IN",
  state: "",
  city: "",
  pinCode: "",
  loginEmail: "",
  password: "",
  confirmPassword: "",
};

const STEPS: {
  title: string;
  icon: typeof UserIcon;
  fields: (keyof FormValues)[];
}[] = [
  {
    title: "Company Information",
    icon: BuildingOffice2Icon,
    fields: [
      "companyName",
      "companyType",
      "cinNumber",
      "panNumber",
      "gstNumber",
      "companyEmail",
      "companyMobile",
      "website",
    ],
  },
  {
    title: "Contact Person Details",
    icon: UserIcon,
    fields: [
      "contactName",
      "designation",
      "contactMobile",
      "contactEmail",
      "alternateMobile",
    ],
  },
  {
    title: "Company Address",
    icon: MapPinIcon,
    fields: ["address", "country", "state", "city", "pinCode"],
  },
  {
    title: "Company Documents",
    icon: DocumentTextIcon,
    fields: [],
  },
  {
    title: "Login Credentials",
    icon: LockClosedIcon,
    fields: ["loginEmail", "password", "confirmPassword"],
  },
];

const DOCUMENT_STEP = 3;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const IMAGE_TYPES: Accept = {
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
};
const DOCUMENT_TYPES: Accept = {
  "application/pdf": [".pdf"],
  ...IMAGE_TYPES,
};

const DOCUMENTS = [
  { key: "panCard", label: "Company PAN Card", required: true },
  { key: "gstCertificate", label: "GST Certificate", required: false },
  {
    key: "incorporation",
    label: "Certificate of Incorporation",
    required: false,
  },
  { key: "rbiCertificate", label: "RBI Certificate", required: false },
  { key: "authorizationLetter", label: "Authorization Letter", required: true },
  { key: "companyLogo", label: "Company Logo", required: false },
  { key: "otherDocument", label: "Other Document", required: false },
] as const;

type DocumentKey = (typeof DOCUMENTS)[number]["key"];
type DocumentFiles = Partial<Record<DocumentKey, File>>;
type DocumentErrors = Partial<Record<DocumentKey, string>>;

function RequiredLabel({ text }: { text: string }) {
  return (
    <>
      {text} <span className="text-error dark:text-error-light">*</span>
    </>
  );
}

interface DropdownOption {
  value: string;
  label: string;
}
interface DropdownProps {
  label: string;
  placeholder: string;
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

function Dropdown({
  label,
  placeholder,
  options,
  value,
  onChange,
  error,
  disabled,
}: DropdownProps) {
  const selected = options.find((o) => o.value === value);
  return (
    <div className="input-root">
      <span className="input-label">
        <RequiredLabel text={label} />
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
                {selected?.label ?? placeholder}
              </span>
              <ChevronDownIcon
                className={clsx(
                  "size-4 shrink-0 transition-transform",
                  open && "rotate-180",
                )}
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
          <MenuItems className="dark:border-dark-500 dark:bg-dark-700 absolute z-100 mt-1.5 max-h-60 w-full min-w-[11rem] overflow-y-auto rounded-lg border border-gray-300 bg-white py-1 font-medium shadow-lg shadow-gray-200/50 outline-hidden focus-visible:outline-hidden dark:shadow-none">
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
                    <span>{option.label}</span>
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

interface DocumentDropzoneProps {
  label: ReactNode;
  accept: Accept;
  formats: string;
  file?: File;
  error?: string;
  existingPath?: string | null;
  onSelect: (file: File) => void;
  onRemove: () => void;
  onReject: (message: string) => void;
}

function DocumentDropzone({
  label,
  accept,
  formats,
  file,
  error,
  existingPath,
  onSelect,
  onRemove,
  onReject,
}: DocumentDropzoneProps) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept,
    maxSize: MAX_FILE_SIZE,
    multiple: false,
    onDropAccepted: (files: File[]) => onSelect(files[0]),
    onDropRejected: (rejections: FileRejection[]) => {
      const code = rejections[0]?.errors[0]?.code;
      if (code === "file-too-large") onReject("File must be 5 MB or smaller");
      else if (code === "too-many-files") onReject("Select only one file");
      else onReject(`Only ${formats} files are allowed`);
    },
  });

  return (
    <div className="min-w-0">
      <p className="dark:text-dark-100 font-medium text-gray-800">{label}</p>
      <p className="mt-1 text-xs">You can upload {formats} files up to 5 MB.</p>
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
      {!file && existingPath && (
        <div className="dark:border-dark-500 mt-3 flex items-center justify-between gap-3 rounded-md border border-gray-200 px-3 py-2 text-sm">
          <span className="dark:text-dark-200 truncate text-gray-600">
            Currently attached
          </span>
          <a
            href={getImageUrl(existingPath, "seller")}
            target="_blank"
            rel="noreferrer"
            className="text-primary-600 dark:text-primary-400 underline"
          >
            View
          </a>
        </div>
      )}

      {file && (
        <div className="mt-4">
          <FileItem handleRemove={onRemove} file={file} />
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------
// Page
// ----------------------------------------------------------------------

export default function CreateSellerPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sellerIdParam = searchParams.get("sellerId");
  const isEdit = Boolean(sellerIdParam);
  const sellerId = sellerIdParam ? Number(sellerIdParam) : null;
  const { setDirty, requestNavigation } = useUnsavedChanges();
  const companyId = getCompanyId();

  const [step, setStep] = useState(0);
  const [companyCode, setCompanyCode] = useState("");
  const [files, setFiles] = useState<DocumentFiles>({});
  const [fileErrors, setFileErrors] = useState<DocumentErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [existingDocs, setExistingDocs] = useState<
    Partial<Record<DocumentKey, string>>
  >({});
  const [loadingSeller, setLoadingSeller] = useState(false);

  const editSchema = useMemo<yup.ObjectSchema<FormValues>>(
    () =>
      yup.object({
        ...schema.fields,
        password: yup
          .string()
          .defined()
          .test(
            "pwd-optional",
            "Password must be at least 8 characters",
            (v) => {
              if (!v) return true; // blank = don't change
              return v.length >= 8;
            },
          ),
        confirmPassword: yup
          .string()
          .defined()
          .test("pwd-match", "Passwords do not match", function (v) {
            const pwd = String(this.parent.password ?? "");
            if (!pwd && !v) return true; // both blank = ok
            return v === pwd;
          }),
      }) as yup.ObjectSchema<FormValues>,
    [],
  );

  const {
    register,
    control,
    handleSubmit,
    trigger,
    setValue,
    clearErrors,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: yupResolver(isEdit ? editSchema : schema),
    defaultValues: DEFAULT_VALUES,
  });

  const companyType = useWatch({ control, name: "companyType" });
  const country = useWatch({ control, name: "country" });
  const state = useWatch({ control, name: "state" });
  const city = useWatch({ control, name: "city" });
  const companyName = watch("companyName");

  // ----- Company code preview (debounced) -----
  useEffect(() => {
    if (!companyName || companyName.trim().length < 3 || !companyId) {
      setCompanyCode("");
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await Get(
          "master/seller/preview-code",
          { companyId, companyName: companyName.trim() },
          false,
        );
        if (res.data?.success) {
          setCompanyCode(res.data.data?.sellerCode || "");
        }
      } catch {
        // silent — preview only
      }
    }, 400);
    return () => clearTimeout(t);
  }, [companyName, companyId]);

  const countryOptions = useMemo(
    () =>
      Country.getAllCountries().map((item) => ({
        value: item.isoCode,
        label: item.name,
      })),
    [],
  );

  const stateOptions = useMemo(
    () =>
      State.getStatesOfCountry(country).map((item) => ({
        value: item.isoCode,
        label: item.name,
      })),
    [country],
  );

  const cityOptions = useMemo(() => {
    if (!state || stateOptions.length === 0) return [];
    const names = City.getCitiesOfState(country, state).map((i) => i.name);
    return Array.from(new Set(names)).map((name) => ({
      value: name,
      label: name,
    }));
  }, [country, state, stateOptions]);

  const hasChanges = isDirty || Object.keys(files).length > 0;

  useEffect(() => {
    setDirty(hasChanges);
    return () => setDirty(false);
  }, [hasChanges, setDirty]);

  const selectValue = (
    name: "companyType" | "country" | "state" | "city",
    value: string,
  ) => {
    setValue(name, value, { shouldDirty: true });
    clearErrors(name);
  };

  const selectFile = (key: DocumentKey, file: File) => {
    setFiles((prev) => ({ ...prev, [key]: file }));
    setFileErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const removeFile = (key: DocumentKey) => {
    setFiles((prev) => {
      const updated = { ...prev };
      delete updated[key];
      return updated;
    });
  };

  // Guard the company-code preview
  useEffect(() => {
    if (isEdit) return; // ← add this line at top
    if (!companyName || companyName.trim().length < 3 || !companyId) {
      setCompanyCode("");
      return;
    }
    // ... existing debounce code
  }, [companyName, companyId, isEdit]);

  // NEW: load seller when editing
  useEffect(() => {
    if (!isEdit || !sellerId || !companyId) return;

    setLoadingSeller(true);
    (async () => {
      try {
        const res = await Get(
          `master/seller/${sellerId}`,
          { companyId },
          false,
        );
        if (!res.data?.success || !res.data.data) {
          toasterrormsg(res.data?.message || "Failed to load seller.");
          navigate("/seller/list");
          return;
        }
        const d = res.data.data;

        reset({
          companyName: d.companyName ?? "",
          companyType: d.companyType ?? "",
          cinNumber: d.cinNumber ?? "",
          panNumber: d.panNumber ?? "",
          gstNumber: d.gstNumber ?? "",
          companyEmail: d.companyEmail ?? "",
          companyMobile: d.companyMobile ?? "",
          website: d.website ?? "",
          contactName: d.contactName ?? "",
          designation: d.designation ?? "",
          contactMobile: d.contactMobile ?? "",
          contactEmail: d.contactEmail ?? "",
          alternateMobile: d.alternateMobile ?? "",
          address: d.address ?? "",
          country: d.country ?? "IN",
          state: d.state ?? "",
          city: d.city ?? "",
          pinCode: d.pinCode ?? "",
          loginEmail: d.loginEmail ?? "",
          password: "",
          confirmPassword: "",
        });

        // Pre-attach already uploaded documents
        const docs: Partial<Record<DocumentKey, string>> = {};
        (
          [
            "panCard",
            "gstCertificate",
            "incorporation",
            "rbiCertificate",
            "authorizationLetter",
            "companyLogo",
            "otherDocument",
          ] as DocumentKey[]
        ).forEach((k) => {
          if (d[k]) docs[k] = d[k] as string;
        });
        setExistingDocs(docs);
        setCompanyCode(d.sellerCode ?? "");
      } catch {
        toasterrormsg("Something went wrong while loading the seller.");
      } finally {
        setLoadingSeller(false);
      }
    })();
  }, [isEdit, sellerId, companyId, reset, navigate]);

  const validateDocuments = () => {
    const nextErrors: DocumentErrors = {};
    DOCUMENTS.forEach((item) => {
      if (item.required && !files[item.key] && !existingDocs[item.key]) {
        nextErrors[item.key] = `${item.label} is required`;
      }
    });
    setFileErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  // ----- MAIN SUBMIT -----
  const handleValidSubmit = async (values: FormValues) => {
    if (!companyId) {
      toasterrormsg("Company ID missing. Please login again.");
      return;
    }

    if (!validateDocuments()) {
      setStep(DOCUMENT_STEP);
      return;
    }

    try {
      const fd = new FormData();

      // Fields
      fd.append("companyId", String(companyId));
      fd.append("companyName", values.companyName.trim());
      fd.append("companyType", values.companyType);
      fd.append("cinNumber", values.cinNumber || "");
      fd.append("panNumber", values.panNumber.toUpperCase());
      fd.append("gstNumber", values.gstNumber || "");
      fd.append("companyEmail", values.companyEmail);
      fd.append("companyMobile", values.companyMobile);
      fd.append("website", values.website || "");

      fd.append("contactName", values.contactName);
      fd.append("designation", values.designation);
      fd.append("contactMobile", values.contactMobile);
      fd.append("contactEmail", values.contactEmail);
      fd.append("alternateMobile", values.alternateMobile || "");

      fd.append("address", values.address);
      fd.append("country", values.country);
      fd.append("state", values.state);
      fd.append("city", values.city);
      fd.append("pinCode", values.pinCode);

      fd.append("loginEmail", values.loginEmail);
      fd.append("password", values.password);
      fd.append("confirmPassword", values.confirmPassword);

      // Files (only those selected)
      (Object.keys(files) as DocumentKey[]).forEach((key) => {
        const f = files[key];
        if (f) fd.append(key, f);
      });

      // (remove the confirmPassword from create too — backend no longer needs it in body,
      //  but harmless to keep for create; for edit it's read separately)
      if (!isEdit) {
        fd.append("password", values.password);
        fd.append("confirmPassword", values.confirmPassword);
      } else {
        // send only if user typed something
        if (values.password) {
          fd.append("password", values.password);
          fd.append("confirmPassword", values.confirmPassword);
        }
        if (sellerId) fd.append("sellerId", String(sellerId));
      }

      const res = isEdit
        ? await Put("master/seller/update", fd, true)
        : await Post("master/seller/create", fd, true);

      if (res.data?.success) {
        toastsuccessmsg(
          res.data?.message || (isEdit ? "Seller updated." : "Seller created."),
        );
        setDirty(false);
        navigate("/seller/list");
      } else {
        toasterrormsg(
          res.data?.message ||
            (isEdit ? "Failed to update seller." : "Failed to create seller."),
        );
      }
    } catch (err: any) {
      toasterrormsg(
        err?.response?.data?.message ||
          (isEdit
            ? "Something went wrong while updating the seller."
            : "Something went wrong while creating the seller."),
      );
    }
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
    } else if (step === DOCUMENT_STEP) {
      if (validateDocuments()) setStep(step + 1);
    } else {
      const isValid = await trigger(STEPS[step].fields, { shouldFocus: true });
      if (isValid) setStep(step + 1);
    }

    setIsChecking(false);
  };

  const CurrentIcon = STEPS[step].icon;

  if (isEdit && loadingSeller) {
    return (
      <Page title="Edit Seller">
        <div className="dark:text-dark-300 p-10 text-center text-sm text-gray-500">
          Loading seller details…
        </div>
      </Page>
    );
  }

  return (
    <Page title={isEdit ? "Edit Seller" : "Create Seller"}>
      <div className="transition-content w-full px-(--margin-x) pb-8">
        <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between lg:py-6">
          <h2 className="dark:text-dark-50 text-xl font-medium text-gray-800 lg:text-2xl">
            {isEdit ? "Edit Seller" : "Create Seller"}
          </h2>
          <Button
            variant="outlined"
            className="w-full sm:w-auto"
            onClick={() => requestNavigation(() => navigate("/seller/list"))}
          >
            Seller List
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
                <div
                  key="company"
                  className="grid grid-cols-1 gap-4 md:grid-cols-2"
                >
                  <Input
                    label={<RequiredLabel text="Company Name" />}
                    placeholder="Enter Company Name"
                    {...register("companyName")}
                    error={errors.companyName?.message}
                  />
                  <Input
                    label="Company Code"
                    value={companyCode || "Auto-generated on save"}
                    description="Preview based on company name and current FY"
                    readOnly
                  />
                  <Dropdown
                    label="Company Type"
                    placeholder="Select Company Type"
                    options={[
                      { value: "Bank", label: "Bank" },
                      { value: "NBFC", label: "NBFC" },
                      {
                        value: "Financial Institution",
                        label: "Financial Institution",
                      },
                    ]}
                    value={companyType}
                    onChange={(v) => selectValue("companyType", v)}
                    error={errors.companyType?.message}
                  />
                  <Input
                    label="CIN Number"
                    placeholder="Enter CIN Number"
                    maxLength={21}
                    {...register("cinNumber")}
                    error={errors.cinNumber?.message}
                  />
                  <Input
                    label={<RequiredLabel text="PAN Number" />}
                    placeholder="Enter PAN Number"
                    maxLength={10}
                    {...register("panNumber")}
                    error={errors.panNumber?.message}
                  />
                  <Input
                    label="GST Number"
                    placeholder="Enter GST Number"
                    maxLength={15}
                    {...register("gstNumber")}
                    error={errors.gstNumber?.message}
                  />
                  <Input
                    label={<RequiredLabel text="Company Email" />}
                    type="email"
                    placeholder="Enter Company Email"
                    {...register("companyEmail")}
                    error={errors.companyEmail?.message}
                  />
                  <Input
                    label={<RequiredLabel text="Company Mobile No." />}
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="Enter Mobile Number"
                    {...register("companyMobile")}
                    error={errors.companyMobile?.message}
                  />
                  <Input
                    label="Website"
                    type="url"
                    placeholder="www.example.com"
                    {...register("website")}
                    error={errors.website?.message}
                  />
                </div>
              )}

              {step === 1 && (
                <div
                  key="contact"
                  className="grid grid-cols-1 gap-4 md:grid-cols-2"
                >
                  <Input
                    label={<RequiredLabel text="Contact Person Name" />}
                    placeholder="Enter Contact Person Name"
                    {...register("contactName")}
                    error={errors.contactName?.message}
                  />
                  <Input
                    label={<RequiredLabel text="Designation" />}
                    placeholder="Enter Designation"
                    {...register("designation")}
                    error={errors.designation?.message}
                  />
                  <Input
                    label={<RequiredLabel text="Mobile No." />}
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="Enter Mobile Number"
                    {...register("contactMobile")}
                    error={errors.contactMobile?.message}
                  />
                  <Input
                    label={<RequiredLabel text="Email Address" />}
                    type="email"
                    placeholder="Enter Email Address"
                    {...register("contactEmail")}
                    error={errors.contactEmail?.message}
                  />
                  <Input
                    label="Alternate Mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="Enter Alternate Mobile"
                    {...register("alternateMobile")}
                    error={errors.alternateMobile?.message}
                  />
                </div>
              )}

              {step === 2 && (
                <div
                  key="address"
                  className="grid grid-cols-1 gap-4 md:grid-cols-2"
                >
                  <div className="md:col-span-2">
                    <Textarea
                      label={<RequiredLabel text="Address" />}
                      placeholder="Enter Company Address"
                      rows={3}
                      {...register("address")}
                      error={errors.address?.message}
                    />
                  </div>
                  <Dropdown
                    label="Country"
                    placeholder="Select Country"
                    options={countryOptions}
                    value={country}
                    onChange={(v) => {
                      if (v === country) return;
                      selectValue("country", v);
                      selectValue("state", "");
                      selectValue("city", "");
                    }}
                    error={errors.country?.message}
                  />
                  {stateOptions.length > 0 ? (
                    <Dropdown
                      label="State"
                      placeholder="Select State"
                      options={stateOptions}
                      value={state}
                      onChange={(v) => {
                        if (v === state) return;
                        selectValue("state", v);
                        selectValue("city", "");
                      }}
                      error={errors.state?.message}
                    />
                  ) : (
                    <Input
                      key="state-input"
                      label={<RequiredLabel text="State" />}
                      placeholder="Enter State"
                      {...register("state")}
                      error={errors.state?.message}
                    />
                  )}
                  {stateOptions.length === 0 ||
                  (state && cityOptions.length === 0) ? (
                    <Input
                      key="city-input"
                      label={<RequiredLabel text="City" />}
                      placeholder="Enter City"
                      {...register("city")}
                      error={errors.city?.message}
                    />
                  ) : (
                    <Dropdown
                      label="City"
                      placeholder={state ? "Select City" : "Select State first"}
                      options={cityOptions}
                      value={city}
                      disabled={!state}
                      onChange={(v) => selectValue("city", v)}
                      error={errors.city?.message}
                    />
                  )}
                  <Input
                    label={<RequiredLabel text="PIN Code" />}
                    placeholder="Enter PIN Code"
                    maxLength={10}
                    {...register("pinCode")}
                    error={errors.pinCode?.message}
                  />
                </div>
              )}

              {step === DOCUMENT_STEP && (
                <div
                  key="documents"
                  className="grid grid-cols-1 gap-6 md:grid-cols-2"
                >
                  {DOCUMENTS.map((item) => {
                    const isLogo = item.key === "companyLogo";
                    return (
                      <DocumentDropzone
                        key={item.key}
                        label={
                          item.required ? (
                            <RequiredLabel text={item.label} />
                          ) : (
                            item.label
                          )
                        }
                        accept={isLogo ? IMAGE_TYPES : DOCUMENT_TYPES}
                        formats={isLogo ? "PNG, JPG" : "PDF, PNG, JPG"}
                        file={files[item.key]}
                        error={fileErrors[item.key]}
                        existingPath={existingDocs[item.key] ?? null}
                        onSelect={(f) => selectFile(item.key, f)}
                        onRemove={() => removeFile(item.key)}
                        onReject={(m) =>
                          setFileErrors((prev) => ({ ...prev, [item.key]: m }))
                        }
                      />
                    );
                  })}
                </div>
              )}

              {step === 4 && (
                <div key="login" className="grid max-w-xl grid-cols-1 gap-4">
                  <Input
                    label={<RequiredLabel text="Mail ID" />}
                    type="email"
                    autoComplete="off"
                    placeholder="Enter Mail ID"
                    {...register("loginEmail")}
                    error={errors.loginEmail?.message}
                  />
                  <Input
                    label={
                      <RequiredLabel
                        text={isEdit ? "New Password" : "Password"}
                      />
                    }
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder={
                      isEdit
                        ? "Leave blank to keep current password"
                        : "Enter Password"
                    }
                    {...register("password")}
                    error={errors.password?.message}
                    description={
                      isEdit
                        ? "Only enter a password if you want to change the current one."
                        : undefined
                    }
                  
                    suffix={
                      <button
                        type="button"
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        onClick={() => setShowPassword((v) => !v)}
                      >
                        {showPassword ? (
                          <EyeSlashIcon className="size-4.5" />
                        ) : (
                          <EyeIcon className="size-4.5" />
                        )}
                      </button>
                    }
                  />
                  <Input
                    label={<RequiredLabel text="Confirm Password" />}
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Enter Password Again"
                    {...register("confirmPassword")}
                    error={errors.confirmPassword?.message}
                    suffix={
                      <button
                        type="button"
                        aria-label={
                          showConfirmPassword
                            ? "Hide password"
                            : "Show password"
                        }
                        onClick={() => setShowConfirmPassword((v) => !v)}
                      >
                        {showConfirmPassword ? (
                          <EyeSlashIcon className="size-4.5" />
                        ) : (
                          <EyeIcon className="size-4.5" />
                        )}
                      </button>
                    }
                  />
                </div>
              )}

              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                {step === 0 ? (
                  <Button
                    className="sm:min-w-28"
                    onClick={() =>
                      requestNavigation(() => navigate("/seller/list"))
                    }
                  >
                    Cancel
                  </Button>
                ) : (
                  <Button
                    className="sm:min-w-28"
                    onClick={() => setStep(step - 1)}
                  >
                    Back
                  </Button>
                )}
                <Button
                  type="submit"
                  color="primary"
                  className="sm:min-w-28"
                  disabled={isChecking}
                >
                  {step === STEPS.length - 1
                    ? isEdit
                      ? "Update Seller"
                      : "Create Seller"
                    : "Next"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </Page>
  );
}
