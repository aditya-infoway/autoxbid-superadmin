import { FileDropzone } from "../FileDropzone"; // Adjust path

// You will pass files state and fileErrors state down from the parent
export function Step5Images({
  files,
  fileErrors,
  onAdd,
  onRemove,
  onReject,
  existingImages = {},
}: any) {
  const IMAGE_FIELDS = [
    { key: "front", label: "Front Image", required: true, multiple: false },
    { key: "rear", label: "Rear Image", required: true, multiple: false },
    { key: "left", label: "Left Side Image", required: true, multiple: false },
    {
      key: "right",
      label: "Right Side Image",
      required: true,
      multiple: false,
    },
    {
      key: "interior",
      label: "Interior Images",
      required: false,
      multiple: true,
    },
    {
      key: "odometer",
      label: "Odometer Image",
      required: false,
      multiple: false,
    },
    { key: "engine", label: "Engine Image", required: false, multiple: false },
    { key: "damage", label: "Damage Image", required: false, multiple: false },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {IMAGE_FIELDS.map((item) => (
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
          accept={{ "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"] }}
          formats="PNG, JPG"
          multiple={item.multiple}
          files={files[item.key] ?? []}
          error={fileErrors[item.key]}
          onAdd={(added: any) => onAdd(item, added)}
          onRemove={(index: number) => onRemove(item.key, index)}
          onReject={(msg: string) => onReject(item.key, msg)}
          existingPaths={
            item.multiple
              ? Array.isArray(existingImages[item.key])
                ? existingImages[item.key]
                : []
              : existingImages[item.key]
                ? [existingImages[item.key]]
                : []
          }
        />
      ))}
    </div>
  );
}
