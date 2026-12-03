import { useDropzone } from "react-dropzone";
import type { Accept, FileRejection } from "react-dropzone";
import { CloudArrowUpIcon } from "@heroicons/react/24/solid";
import { Button } from "@/components/ui";
import { FileItem } from "@/components/shared/form/FileItem";
import clsx from "clsx";
import { ReactNode } from "react";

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

export function FileDropzone({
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
    maxSize: 5 * 1024 * 1024, // 5MB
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