import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { CheckIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";

import { Page } from "@/components/shared/Page";
import { Button, Card } from "@/components/ui";
import { useUnsavedChanges } from "@/app/contexts/unsavedChanges/context";
import { Post, Get, Put, toasterrormsg, toastsuccessmsg } from "@/ApiHelper";
import { getCompanyId } from "@/app/pages/master/shared/company";

import { FormValues, schema, DEFAULT_VALUES, STEPS } from "./auctionSchema";
import { Step1Company } from "./steps/Step1Company";
import { Step2Vehicle } from "./steps/Step2Vehicle";
import { Step3Specs } from "./steps/Step3Specs";
import { Step4Location } from "./steps/Step4Location";
import { Step5Images } from "./steps/Step5Images";
import { Step6Documents } from "./steps/Step6Documents";
import { Step7Pricing } from "./steps/Step7Pricing";
import { Step8Schedule } from "./steps/Step8Schedule";
import { Step9Review } from "./steps/Step9Review";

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
type FileMap = Partial<Record<FileKey, File[]>>;
type FileErrors = Partial<Record<FileKey, string>>;

export default function CreateAuctionPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const auctionIdParam = searchParams.get("auctionId");
  const isEdit = Boolean(auctionIdParam);
  const editingAuctionId = auctionIdParam ? Number(auctionIdParam) : null;
  const [loadingData, setLoadingData] = useState(isEdit);
  const { setDirty, requestNavigation } = useUnsavedChanges();
  const companyId = getCompanyId();

  const [step, setStep] = useState(0);
  const [auctionNo, setAuctionNo] = useState("AUC0001"); // Will update from backend later
  const [files, setFiles] = useState<FileMap>({});
  const [fileErrors, setFileErrors] = useState<FileErrors>({});
  const [isChecking, setIsChecking] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // State to hold companies for Step 9 preview
  const [companies, setCompanies] = useState<any[]>([]);
  const [existingImages, setExistingImages] = useState<any>({});
  const [existingDocs, setExistingDocs] = useState<any>({});

  const form = useForm<FormValues>({
    resolver: yupResolver(schema),
    defaultValues: { ...DEFAULT_VALUES, status: "draft" } as any,
  });

  const {
    handleSubmit,
    trigger,
    getValues,
    watch,
    reset,
    formState: { isDirty },
  } = form;

  // Watch sellerId to find the selected company for Step 9
  const selectedSellerId = watch("sellerId");
  const selectedCompany = companies.find(
    (c) => String(c.sellerId) === selectedSellerId,
  );

  // Fetch real companies on mount
  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        const res = await Get("master/seller/list", { companyId }, false);
        if (res.data?.success) setCompanies(res.data.data || []);
      } catch {
        // silent
      }
    };
    fetchCompanies();
  }, [companyId]);

  useEffect(() => {
    if (!isEdit || !editingAuctionId) return;
    const fetchAuction = async () => {
      try {
        const res = await Get(
          `master/auction/${editingAuctionId}`,
          { companyId },
          false,
        );
        if (res.data?.success) {
          const data = res.data.data;
          setAuctionNo(data.auctionNo || "AUC0001");
          reset({
            sellerId: String(data.sellerId || ""),
            status: data.status || "draft",
            category: data.category || "",
            brand: data.brand || "",
            model: data.model || "",
            year: data.year || "",
            registrationNo: data.registrationNo || "",
            registrationState: data.registrationState || "",
            rtoCode: data.rtoCode || "",
            chassisNo: data.chassisNo || "",
            engineNo: data.engineNo || "",
            fuelType: data.fuelType || "",
            transmission: data.transmission || "",
            ownership: data.ownership || "",
            kmDriven: data.kmDriven || "",
            vehicleColor: data.vehicleColor || "",
            engineCapacity: data.engineCapacity || "",
            vehicleCondition: data.vehicleCondition || "",
            insuranceStatus: data.insuranceStatus || "",
            insuranceExpiry: data.insuranceExpiry || "",
            batteryCondition: data.batteryCondition || "",
            tyreCondition: data.tyreCondition || "",
            yardState: data.yardState || "",
            yardCity: data.yardCity || "",
            yardName: data.yardName || "",
            yardAddress: data.yardAddress || "",
            yardContactPerson: data.yardContactPerson || "",
            yardContactNumber: data.yardContactNumber || "",
            inspectionAvailable: data.inspectionAvailable || "",
            inspectionStartDate: data.inspectionStartDate || "",
            inspectionEndDate: data.inspectionEndDate || "",
            inspectionFrom: data.inspectionFrom || "",
            inspectionTo: data.inspectionTo || "",
            startingBid: String(data.startingBid || ""),
            reservePrice: String(data.reservePrice || ""),
            bidIncrement: String(data.bidIncrement || ""),
            securityDeposit: String(data.securityDeposit || ""),
            buyerFee: String(data.buyerFee || ""),
            gstRate: data.gstRate || "",
            paymentDeadline: data.paymentDeadline || "",
            auctionType: data.auctionType || "",
            auctionStart: data.auctionStart || "",
            auctionEnd: data.auctionEnd || "",
            autoExtension: data.autoExtension || "No",
            extensionMinutes: data.extensionMinutes || "",
            maxExtensions: data.maxExtensions || "",
            terms: data.terms || "",
            isSponsored: Boolean(data.isSponsored),
          } as any);
          setExistingImages(data.images || {});
          setExistingDocs(data.documents || {});
        }
      } catch {
        toasterrormsg("Failed to load auction details.");
        navigate("/seller/auction");
      } finally {
        setLoadingData(false);
      }
    };
    fetchAuction();
  }, [isEdit, editingAuctionId, companyId, reset, navigate]);

  const hasChanges =
    isDirty || Object.values(files).some((f) => (f?.length ?? 0) > 0);

  useEffect(() => {
    setDirty(hasChanges);
    return () => setDirty(false);
  }, [hasChanges, setDirty]);

  const goToList = () => requestNavigation(() => navigate("/seller/auction"));

  const handleNext = async () => {
    const fieldsToValidate = STEPS[step].fields as any;
    const isStepValid = await trigger(fieldsToValidate, { shouldFocus: true });

    if (step === 4) {
      const errs: FileErrors = {};
      if (!files.front?.length && !existingImages.front)
        errs.front = "Front Image is required";
      if (!files.rear?.length && !existingImages.rear)
        errs.rear = "Rear Image is required";
      if (!files.left?.length && !existingImages.left)
        errs.left = "Left Image is required";
      if (!files.right?.length && !existingImages.right)
        errs.right = "Right Image is required";
      setFileErrors(errs);
      if (Object.keys(errs).length > 0) return;
    }

    if (step === 5) {
      const errs: FileErrors = {};
      if (!files.rcBook?.length && !existingDocs.rcBook)
        errs.rcBook = "RC Book is required";
      setFileErrors(errs);
      if (Object.keys(errs).length > 0) return;
    }

    if (isStepValid) setStep((s) => s + 1);
  };

  // 🟢 API SAVE LOGIC (Used for both Save Draft and Publish)
  const submitAuction = async (customStatus?: string) => {
    if (isChecking) return;
    setIsChecking(true);

    try {
      const data = getValues();
      const fd = new FormData();

      Object.keys(data).forEach((key) => {
        if (key === "status" || key === "companyId") return;
        const val = data[key as keyof FormValues];
        if (val !== undefined && val !== null) fd.append(key, String(val));
      });

      fd.append("companyId", String(companyId));
      fd.append("status", customStatus || data.status || "draft");

      Object.keys(files).forEach((key) => {
        const fileList = files[key as FileKey];
        if (fileList) fileList.forEach((file) => fd.append(key, file));
      });

      let res;
      if (isEdit && editingAuctionId) {
        fd.append("auctionId", String(editingAuctionId));
        res = await Put("master/auction/update", fd, true);
      } else {
        res = await Post("master/auction/create", fd, true);
      }

      if (res.data.success) {
        toastsuccessmsg(
          isEdit
            ? "Auction updated successfully!"
            : customStatus === "draft"
              ? "Draft saved!"
              : "Auction published!",
        );

        // 🟢 THE FIX: Reset form and clear dirty state BEFORE navigating
        reset(DEFAULT_VALUES);
        setFiles({});
        setFileErrors({});
        setDirty(false);
        setTimeout(() => {
          requestNavigation(() => navigate("/seller/auction"));
        }, 0);
      } else {
        toasterrormsg(res.data?.message || "Failed to save.");
      }
    } catch (err: any) {
      toasterrormsg(err.response?.data?.message || "Something went wrong.");
    } finally {
      setIsChecking(false);
    }
  };

  const handleSaveDraft = async () => {
    // Draft only requires sellerId
    const isValid = await trigger("sellerId", { shouldFocus: true });
    if (isValid) submitAuction("draft");
    else setStep(0);
  };

  const onSubmit = () => {
    submitAuction(); // Uses status from Step 9 dropdown
  };

  const addFiles = (
    item: { key: FileKey; multiple: boolean },
    added: File[],
  ) => {
    setFiles((prev) => ({
      ...prev,
      [item.key]: item.multiple
        ? [...(prev[item.key] ?? []), ...added]
        : added.slice(0, 1),
    }));
    setFileErrors((prev) => ({ ...prev, [item.key]: undefined }));
  };

  const removeFile = (key: FileKey, index: number) => {
    setFiles((prev) => ({
      ...prev,
      [key]: (prev[key] ?? []).filter((_, i) => i !== index),
    }));
  };

  const rejectFile = (key: FileKey, message: string) => {
    setFileErrors((prev) => ({ ...prev, [key]: message }));
  };

  const CurrentIcon = STEPS[step].icon;

  if (isEdit && loadingData) {
    return (
      <Page title="Edit Auction">
        <div className="p-10 text-center text-sm text-gray-500">
          Loading auction details...
        </div>
      </Page>
    );
  }

  return (
    <Page title={isEdit ? "Edit Auction" : "Create Auction"}>
      <div className="transition-content w-full px-(--margin-x) pb-8">
        <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between lg:py-6">
          <h2 className="dark:text-dark-50 text-xl font-medium text-gray-800 lg:text-2xl">
            {isEdit ? "Edit Auction" : "Create Auction"}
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
          <ol className="flex flex-wrap gap-2 lg:col-span-3 lg:flex-col lg:flex-nowrap lg:gap-6">
            {STEPS.map((item, index) => {
              const StepIcon = index < step ? CheckIcon : item.icon;
              return (
                <li key={item.title} className="flex items-center gap-4">
                  <span
                    className={clsx(
                      "flex size-9 shrink-0 items-center justify-center rounded-full lg:size-12",
                      index < step
                        ? "bg-primary-600 text-white"
                        : index === step
                          ? "border-primary-600 text-primary-600 border-2"
                          : "dark:bg-dark-600 bg-gray-200 text-gray-600",
                    )}
                  >
                    <StepIcon className="size-5" />
                  </span>
                  <div className="hidden lg:block">
                    <p className="text-xs text-gray-500">Step {index + 1}</p>
                    <p
                      className={clsx(
                        "font-medium",
                        index === step ? "text-primary-600" : "text-gray-800",
                      )}
                    >
                      {item.title}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>

          <Card className="lg:col-span-9">
            <div className="flex items-center gap-3 border-b border-gray-200 p-4">
              <CurrentIcon className="text-primary-600 size-6 shrink-0" />
              <div>
                <p className="text-xs text-gray-500 lg:hidden">
                  Step {step + 1} of {STEPS.length}
                </p>
                <h3 className="text-lg font-medium text-gray-800">
                  {STEPS[step].title}
                </h3>
              </div>
            </div>

            <form
              noValidate
              onSubmit={handleSubmit(onSubmit)}
              className="p-4 sm:p-5"
            >
              {step === 0 && <Step1Company form={form} />}
              {step === 1 && <Step2Vehicle form={form} />}
              {step === 2 && <Step3Specs form={form} />}
              {step === 3 && <Step4Location form={form} />}
              {step === 4 && (
                <Step5Images
                  files={files}
                  fileErrors={fileErrors}
                  onAdd={addFiles}
                  onRemove={removeFile}
                  onReject={rejectFile}
                  existingImages={existingImages}
                />
              )}
              {step === 5 && (
                <Step6Documents
                  files={files}
                  fileErrors={fileErrors}
                  onAdd={addFiles}
                  onRemove={removeFile}
                  onReject={rejectFile}
                  existingDocs={existingDocs}
                />
              )}
              {step === 6 && <Step7Pricing form={form} />}
              {step === 7 && <Step8Schedule form={form} />}

              {step === 8 && (
                <Step9Review
                  form={form}
                  auctionNo={auctionNo}
                  showPreview={showPreview}
                  selectedCompany={selectedCompany} // <-- Pass data
                />
              )}

              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:flex-wrap sm:justify-end">
                <Button
                  type="button"
                  className="sm:min-w-28"
                  onClick={goToList}
                >
                  Cancel
                </Button>
                {step > 0 && (
                  <Button
                    type="button"
                    className="sm:min-w-28"
                    onClick={() => setStep((s) => s - 1)}
                  >
                    Back
                  </Button>
                )}

                {step < STEPS.length - 1 ? (
                  <Button
                    type="button"
                    color="primary"
                    className="sm:min-w-28"
                    onClick={handleNext}
                  >
                    Next
                  </Button>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="outlined"
                      className="sm:min-w-28"
                      disabled={isChecking}
                      onClick={handleSaveDraft}
                    >
                      Save Draft
                    </Button>
                    <Button
                      type="button"
                      variant="outlined"
                      className="sm:min-w-28"
                      onClick={() => setShowPreview((v) => !v)}
                    >
                      {showPreview ? "Hide Preview" : "Preview"}
                    </Button>

                    <Button
                      type="submit"
                      color="primary"
                      className="sm:min-w-28"
                      disabled={isChecking}
                    >
                      {isEdit ? "Update Auction" : "Publish Auction"}
                    </Button>
                  </>
                )}
              </div>
            </form>
          </Card>
        </div>
      </div>
    </Page>
  );
}
