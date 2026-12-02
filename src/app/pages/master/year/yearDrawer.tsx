import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/solid";
import { Controller, useForm } from "react-hook-form";
import { Fragment, useEffect, useMemo } from "react";

import { Combobox } from "@/components/shared/form/StyledCombobox";
import { Button, Input } from "@/components/ui";
import { Year } from "./data";

interface OptionItem {
  id: string;
  label: string;
}

interface ModelOptionItem extends OptionItem {
  brandId: string;
}

interface BrandOptionItem extends OptionItem {
  categoryId: string;
}

interface YearDrawerProps {
  isOpen: boolean;
  close: () => void;
  year: Year | null;
  categories: OptionItem[];
  brands: BrandOptionItem[];
  models: ModelOptionItem[]; // sirf active models (brandId ke saath)
  onSave: (year: Year) => void;
}

export function YearDrawer({
  isOpen,
  close,
  year,
  categories,
  brands,
  models,
  onSave,
}: YearDrawerProps) {
  const isEdit = Boolean(year?.id);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    watch,
    formState: { errors },
  } = useForm<Year>({
    defaultValues: {
      categoryId: "",
      brandId: "",
      modelId: "",
      year: "",
      status: "active",
    },
  });

  const status = watch("status");
  const selectedCategory = watch("categoryId");
  const selectedBrand = watch("brandId");

  useEffect(() => {
    if (isOpen) {
      reset(
        year || {
          id: "",
          categoryId: "",
          brandId: "",
          modelId: "",
          year: "",
          status: "active",
        },
      );
    }
  }, [isOpen, year, reset]);

  // Sirf selected category ke brands
  const brandOptions = useMemo(
    () => brands.filter((item) => item.categoryId === selectedCategory),
    [brands, selectedCategory],
  );

  // Sirf selected brand ke models
  const modelOptions = useMemo(
    () =>
      models
        .filter((item) => item.brandId === selectedBrand)
        .map((item) => ({ id: item.id, label: item.label })),
    [models, selectedBrand],
  );

  const handleClose = () => {
    reset();
    close();
  };

  const onSubmit = (data: Year) => {
    onSave({ ...data, id: year?.id || "" });
    handleClose();
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-100" onClose={handleClose}>
        <TransitionChild
          as="div"
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
          className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm"
        />

        <TransitionChild
          as={DialogPanel}
          enter="ease-out transform-gpu transition-transform duration-200"
          enterFrom="translate-x-full"
          enterTo="translate-x-0"
          leave="ease-in transform-gpu transition-transform duration-200"
          leaveFrom="translate-x-0"
          leaveTo="translate-x-full"
          className="dark:bg-dark-700 fixed top-0 right-0 flex h-full w-full max-w-md flex-col bg-white"
        >
          {/* Header */}
          <div className="bg-primary-600 dark:bg-primary-500 flex items-center justify-between px-5 py-4">
            <h3 className="text-lg font-semibold text-white">
              {isEdit ? "Edit Year" : "Create Year"}
            </h3>

            <Button
              onClick={handleClose}
              variant="flat"
              isIcon
              className="size-6 rounded-full text-white"
            >
              <XMarkIcon className="size-4.5" />
            </Button>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex grow flex-col overflow-hidden"
          >
            <div className="grow space-y-5 overflow-y-auto px-5 py-5">
              {/* Select Category */}
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Select Category
                </label>
                <Controller
                  control={control}
                  name="categoryId"
                  rules={{ required: "Category is required" }}
                  render={({ field: { value, onChange } }) => (
                    <Combobox
                      data={categories}
                      value={
                        categories.find((item) => item.id === value) || null
                      }
                      onChange={(item: any) => {
                        onChange(item?.id ?? "");
                        setValue("brandId", "");
                        setValue("modelId", "");
                      }}
                      displayField="label"
                      searchFields={["label"]}
                      placeholder="Select category"
                      error={errors.categoryId?.message}
                    />
                  )}
                />
              </div>

              {/* Select Brand */}
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Select Brand
                </label>
                <Controller
                  control={control}
                  name="brandId"
                  rules={{ required: "Brand is required" }}
                  render={({ field: { value, onChange } }) => (
                    <Combobox
                      data={brandOptions}
                      value={
                        brandOptions.find((item) => item.id === value) || null
                      }
                      onChange={(item: any) => {
                        onChange(item?.id ?? "");
                        setValue("modelId", ""); // brand badle to model reset
                      }}
                      displayField="label"
                      searchFields={["label"]}
                      placeholder={
                        selectedCategory
                          ? "Select brand"
                          : "Select category first"
                      }
                      error={errors.brandId?.message}
                    />
                  )}
                />
              </div>

              {/* Select Model (selected brand ke models) */}
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Select Model
                </label>
                <Controller
                  control={control}
                  name="modelId"
                  rules={{ required: "Model is required" }}
                  render={({ field: { value, onChange } }) => (
                    <Combobox
                      data={modelOptions}
                      value={
                        modelOptions.find((item) => item.id === value) || null
                      }
                     onChange={(item: any) => onChange(item?.id ?? "")}
                      displayField="label"
                      searchFields={["label"]}
                      placeholder={
                        selectedBrand ? "Select model" : "Select brand first"
                      }
                      error={errors.modelId?.message}
                    />
                  )}
                />
              </div>

              {/* Year */}
              <Input
                type="number"
                label="Year"
                placeholder="Enter year (e.g. 2024)"
                {...register("year", {
                  required: "Year is required",
                  min: { value: 1900, message: "Enter a valid year" },
                  max: { value: 2100, message: "Enter a valid year" },
                  pattern: {
                    value: /^\d{4}$/,
                    message: "Year must be 4 digits",
                  },
                })}
                error={errors.year?.message}
              />

              {/* Status Toggle */}
              <div>
                <label className="mb-3 block text-sm font-medium">Status</label>

                <div className="flex items-center">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={status === "active"}
                    onClick={() =>
                      setValue(
                        "status",
                        status === "active" ? "inactive" : "active",
                      )
                    }
                    className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                      status === "active"
                        ? "bg-primary-600 dark:bg-primary-500"
                        : "dark:bg-dark-400 bg-gray-400"
                    }`}
                  >
                    <span
                      className={`inline-block size-5 transform rounded-full bg-white transition-transform ${
                        status === "active" ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>

                  <span
                    className={`ml-3 text-sm font-medium ${
                      status === "active"
                        ? "text-primary-600 dark:text-primary-400"
                        : "text-gray-500"
                    }`}
                  >
                    {status === "active" ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 border-t px-5 py-4">
              <Button type="button" onClick={handleClose}>
                Cancel
              </Button>

              <Button type="submit" color="primary">
                {isEdit ? "Update" : "Create"}
              </Button>
            </div>
          </form>
        </TransitionChild>
      </Dialog>
    </Transition>
  );
}
