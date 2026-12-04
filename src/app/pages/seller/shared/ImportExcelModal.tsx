import {
  Dialog,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import {
  ArrowDownTrayIcon,
  CheckCircleIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  TrashIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { ArrowUpTrayIcon } from "@heroicons/react/24/solid";
import clsx from "clsx";
import { Fragment, useRef, useState } from "react";

import { Button } from "@/components/ui";
import { IMPORT_EXT } from "./toXlsxFile";

export interface ImportResult {
  total: number;
  success: number;
  failed: number;
  errors: { row: number; message: string }[];
}

interface ImportExcelModalProps {
  open: boolean;
  title?: string;
  onClose: () => void;
  onDownloadTemplate: () => void;
  onImport: (file: File) => Promise<void>;
  loading?: boolean;
  result?: ImportResult | null;
}

const MAX_SIZE_MB = 5;

export function ImportExcelModal({
  open,
  title = "Import from Excel",
  onClose,
  onDownloadTemplate,
  onImport,
  loading = false,
  result = null,
}: ImportExcelModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const pickFile = (f?: File) => {
    if (!f) return;
    if (!IMPORT_EXT.test(f.name)) {
      setError("Only .xlsx, .xls or .csv files are allowed.");
      return;
    }
    if (f.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`File must be smaller than ${MAX_SIZE_MB} MB.`);
      return;
    }
    setError("");
    setFile(f);
  };

  const handleClose = () => {
    if (loading) return;
    setFile(null);
    setError("");
    onClose();
  };

  return (
    <Transition appear show={open} as={Fragment}>
      <Dialog as="div" className="relative z-100" onClose={handleClose}>
        <TransitionChild
          as={Fragment}
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm" />
        </TransitionChild>

        <div className="fixed inset-0 flex items-center justify-center p-4">
          <TransitionChild
            as={Fragment}
            enter="ease-out duration-200"
            enterFrom="opacity-0 scale-95"
            enterTo="opacity-100 scale-100"
            leave="ease-in duration-150"
            leaveFrom="opacity-100 scale-100"
            leaveTo="opacity-0 scale-95"
          >
            <DialogPanel className="dark:bg-dark-700 w-full max-w-xl rounded-xl bg-white shadow-xl">
              {/* Header */}
              <div className="dark:border-dark-500 flex items-center justify-between border-b border-gray-200 px-5 py-4">
                <DialogTitle className="dark:text-dark-50 text-base font-medium text-gray-800">
                  {title}
                </DialogTitle>
                <button
                  onClick={handleClose}
                  className="dark:hover:bg-dark-600 rounded-md p-1 text-gray-500 hover:bg-gray-100"
                >
                  <XMarkIcon className="size-5" />
                </button>
              </div>

              <div className="space-y-5 px-5 py-5">
                {/* Step 1 */}
                <div className="dark:border-dark-500 flex items-center justify-between gap-3 rounded-lg border border-gray-200 p-4">
                  <div className="flex items-start gap-3">
                    <span className="bg-primary-600 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium text-white">
                      1
                    </span>
                    <div>
                      <p className="dark:text-dark-50 text-sm font-medium text-gray-800">
                        Download the template
                      </p>
                      <p className="text-xs text-gray-500">
                        Fill your data in the same column format.
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outlined"
                    className="h-9 shrink-0 gap-2 rounded-md px-3 text-sm"
                    onClick={onDownloadTemplate}
                  >
                    <ArrowDownTrayIcon className="text-success-600 size-4" />
                    <span>Template</span>
                  </Button>
                </div>

                {/* Step 2 */}
                <div>
                  <div className="mb-2 flex items-center gap-3">
                    <span className="bg-primary-600 flex size-6 items-center justify-center rounded-full text-xs font-medium text-white">
                      2
                    </span>
                    <p className="dark:text-dark-50 text-sm font-medium text-gray-800">
                      Upload the filled file
                    </p>
                  </div>

                  {!file ? (
                    <div
                      onClick={() => inputRef.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragging(true);
                      }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragging(false);
                        pickFile(e.dataTransfer.files?.[0]);
                      }}
                      className={clsx(
                        "flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors",
                        dragging
                          ? "border-primary-500 bg-primary-50 dark:bg-primary-500/10"
                          : "dark:border-dark-400 hover:border-primary-400 border-gray-300",
                      )}
                    >
                      <ArrowUpTrayIcon className="mb-2 size-8 text-gray-400" />
                      <p className="dark:text-dark-100 text-sm text-gray-700">
                        <span className="text-primary-600 font-medium">
                          Click to upload
                        </span>{" "}
                        or drag and drop
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        .xlsx, .xls or .csv (max {MAX_SIZE_MB} MB)
                      </p>
                    </div>
                  ) : (
                    <div className="dark:border-dark-500 flex items-center justify-between rounded-lg border border-gray-200 p-3">
                      <div className="flex items-center gap-3">
                        <DocumentTextIcon className="text-success-600 size-8" />
                        <div>
                          <p className="dark:text-dark-50 text-sm font-medium text-gray-800">
                            {file.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {(file.size / 1024).toFixed(1)} KB
                          </p>
                        </div>
                      </div>
                      {!loading && (
                        <button
                          onClick={() => setFile(null)}
                          className="text-error-600 hover:bg-error-50 rounded-md p-1"
                        >
                          <TrashIcon className="size-5" />
                        </button>
                      )}
                    </div>
                  )}

                  <input
                    ref={inputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={(e) => {
                      pickFile(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  {error && (
                    <p className="text-error-600 mt-2 text-xs">{error}</p>
                  )}
                </div>

                {/* Result */}
                {result && (
                  <div className="dark:border-dark-500 rounded-lg border border-gray-200 p-4">
                    <div className="flex items-center gap-4 text-sm">
                      <span className="text-success-600 flex items-center gap-1">
                        <CheckCircleIcon className="size-5" />
                        {result.success} imported
                      </span>
                      {result.failed > 0 && (
                        <span className="text-error-600 flex items-center gap-1">
                          <ExclamationTriangleIcon className="size-5" />
                          {result.failed} failed
                        </span>
                      )}
                      <span className="ml-auto text-xs text-gray-500">
                        {result.total} rows
                      </span>
                    </div>
                    {result.errors.length > 0 && (
                      <ul className="dark:bg-dark-600 dark:text-dark-100 mt-3 max-h-32 space-y-1 overflow-y-auto rounded-md bg-gray-50 p-2 text-xs text-gray-600">
                        {result.errors.map((er, i) => (
                          <li key={i}>
                            Row {er.row}: {er.message}
                          </li>
                        ))}
                      </ul>
                    )}
                    {result.failed > 0 && (
                      <p className="mt-2 text-xs text-gray-500">
                        An Excel file with each error and how to fix it was
                        downloaded. Fix it and upload it again.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="dark:border-dark-500 flex justify-end gap-2 border-t border-gray-200 px-5 py-3">
                <Button
                  variant="outlined"
                  className="h-9 rounded-md px-4 text-sm"
                  onClick={handleClose}
                  disabled={loading}
                >
                  {result ? "Close" : "Cancel"}
                </Button>
                <Button
                  color="primary"
                  className="h-9 gap-2 rounded-md px-4 text-sm"
                  disabled={!file || loading}
                  onClick={() => file && onImport(file)}
                >
                  <ArrowUpTrayIcon className="size-4" />
                  <span>{loading ? "Importing..." : "Import"}</span>
                </Button>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </Transition>
  );
}
