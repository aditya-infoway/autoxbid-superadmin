import { FileDropzone } from "../FileDropzone";

export function Step6Documents({
  files,
  fileErrors,
  onAdd,
  onRemove,
  onReject,
  existingDocs = {},
}: any) {
  const DOC_FIELDS = [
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

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {DOC_FIELDS.map((item) => (
        <FileDropzone
          key={item.key}
          label={
            item.required ? (
              <>
                {item.label} <span className="text-error">*</span>
              </>
            ) : (
              item.label
            )
          }
          accept={{
            "application/pdf": [".pdf"],
            "image/png": [".png"],
            "image/jpeg": [".jpg", ".jpeg"],
          }}
          formats="PDF, PNG, JPG"
          multiple={item.multiple}
          files={files[item.key] ?? []}
          error={fileErrors[item.key]}
          onAdd={(added: any) => onAdd(item, added)}
          onRemove={(index: number) => onRemove(item.key, index)}
          onReject={(msg: string) => onReject(item.key, msg)}
          existingPaths={
            item.multiple
              ? Array.isArray(existingDocs[item.key])
                ? existingDocs[item.key]
                : []
              : existingDocs[item.key]
                ? [existingDocs[item.key]]
                : []
          }
        />
      ))}
    </div>
  );
}
