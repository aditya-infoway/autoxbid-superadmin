import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/solid";
import { useForm } from "react-hook-form";
import { Fragment, useEffect } from "react";

import { Button, Input } from "@/components/ui";
import { Category } from "./data";

interface CategoryDrawerProps {
  isOpen: boolean;
  close: () => void;
  category: Category | null;
  onSave: (category: Category) => void;
}

export function CategoryDrawer({
  isOpen,
  close,
  category,
  onSave,
}: CategoryDrawerProps) {
  const isEdit = Boolean(category?.id);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<Category>({
    defaultValues: {
      categoryName: "",
      status: "active",
    },
  });

  const status = watch("status");

  useEffect(() => {
    if (isOpen) {
      reset(
        category || {
          id: "",
          categoryName: "",
          status: "active",
        },
      );
    }
  }, [isOpen, category, reset]);

  const handleClose = () => {
    reset();
    close();
  };

  const onSubmit = (data: Category) => {
    onSave({
      ...data,
      id: category?.id || "",
    });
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
          className="fixed top-0 right-0 flex h-full w-full max-w-md flex-col bg-white dark:bg-dark-700"
        >
          <div className="bg-primary-600 dark:bg-primary-500 flex items-center justify-between px-5 py-4">
            <h3 className="text-lg font-semibold text-white">
              {isEdit ? "Edit Category" : "Create Category"}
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
              <Input
                label="Category Name"
                placeholder="Enter Category Name"
                {...register("categoryName", {
                  required: "Category Name is required",
                })}
                error={errors.categoryName?.message}
              />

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