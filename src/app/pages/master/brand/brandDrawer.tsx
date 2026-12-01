import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/solid";
import { XMarkIcon as XMarkIconSm } from "@heroicons/react/20/solid";
import { HiPencil } from "react-icons/hi";
import { Controller, useForm } from "react-hook-form";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { Fragment, useEffect, useState } from "react";

import { PreviewImg } from "@/components/shared/PreviewImg";
import { Avatar, Button, Input, Upload } from "@/components/ui";
import { Brand } from "./data";

interface BrandDrawerProps {
  isOpen: boolean;
  close: () => void;
  brand: Brand | null;
  categories: { id: string; label: string }[];
  onSave: (brand: Brand) => void;
}

export function BrandDrawer({
  isOpen,
  close,
  brand,
  categories,
  onSave,
}: BrandDrawerProps) {
  const isEdit = Boolean(brand?.id);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [existingLogoUrl, setExistingLogoUrl] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    watch,
    formState: { errors },
  } = useForm<Brand>({
    defaultValues: {
      categoryId: "",
      brandName: "",
      logo: "",
      status: "active",
    },
  });

  const status = watch("status");
  const categoryId = watch("categoryId");

  useEffect(() => {
    if (isOpen) {
      reset(
        brand || {
          id: "",
          categoryId: "",
          brandName: "",
          logo: "",
          status: "active",
        },
      );

      setExistingLogoUrl(brand?.logo || "");
      setLogoFile(null);
    }
  }, [isOpen, brand, reset]);

  const handleClose = () => {
    reset();
    setExistingLogoUrl("");
    setLogoFile(null);
    close();
  };

  const onSubmit = (data: Brand) => {
    onSave({
      ...data,
      id: brand?.id || "",
      logo: logoFile ? URL.createObjectURL(logoFile) : data.logo,
      ...(logoFile ? { logoFile } : {}),
    } as Brand);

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
              {isEdit ? "Edit Brand" : "Create Brand"}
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
              {/* Brand Logo */}
              <div className="flex flex-col space-y-1.5">
                <span className="dark:text-dark-100 text-base font-medium text-gray-800">
                  Brand Logo
                </span>

                <Avatar
                  size={20}
                  imgComponent={PreviewImg}
                  imgProps={{ file: logoFile } as any}
                  src={
                    existingLogoUrl || "/images/logos/company-placeholder.svg"
                  }
                  classNames={{
                    root: "ring-primary-600 dark:ring-primary-500 dark:ring-offset-dark-700 rounded-xl ring-offset-[3px] ring-offset-white transition-all hover:ring-3",
                    display: "rounded-xl",
                  }}
                  indicator={
                    <div className="dark:bg-dark-700 absolute right-0 bottom-0 -m-1 flex items-center justify-center rounded-full bg-white">
                      {logoFile ? (
                        <Button
                          type="button"
                          onClick={() => setLogoFile(null)}
                          isIcon
                          className="size-6 rounded-full"
                        >
                          <XMarkIconSm className="size-4" />
                        </Button>
                      ) : (
                        <Upload
                          name="logo"
                          onChange={(files) => setLogoFile(files[0])}
                          accept="image/png,image/jpeg,image/webp"
                        >
                          {({ ...props }) => (
                            <Button
                              type="button"
                              isIcon
                              className="size-6 rounded-full"
                              {...props}
                            >
                              <HiPencil className="size-3.5" />
                            </Button>
                          )}
                        </Upload>
                      )}
                    </div>
                  }
                />

                <p className="text-xs text-gray-500">PNG, JPG or WEBP</p>
              </div>

              {/* Category */}
              <Controller
                name="categoryId"
                control={control}
                rules={{ required: "Please select a category" }}
                render={({ field }) => (
                  <div>
                    <Listbox
                      data={categories}
                      value={
                        categories.find((c) => c.id === field.value) || null
                      }
                      onChange={(item) => field.onChange(item.id)}
                      label="Category"
                      placeholder="Select Category"
                      displayField="label"
                    />
                    {errors.categoryId && (
                      <p className="mt-1 text-xs text-red-500">
                        {errors.categoryId.message}
                      </p>
                    )}
                  </div>
                )}
              />

              {/* Brand Name */}
              <Input
                label="Brand Name"
                placeholder={
                  categoryId ? "Enter Brand Name" : "Select category first"
                }
                disabled={!categoryId}
                {...register("brandName", {
                  required: "Brand Name is required",
                })}
                error={errors.brandName?.message}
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
