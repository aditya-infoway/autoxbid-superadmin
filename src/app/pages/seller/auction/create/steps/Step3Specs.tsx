import {  useWatch } from "react-hook-form";
import { Input } from "@/components/ui";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { DatePicker } from "@/components/shared/form/Datepicker";
import { DescriptionEditor } from "../DescriptionEditor"; // <-- IMPORT IT
import {
  FUEL_TYPES,
  TRANSMISSIONS,
  OWNERSHIPS,
  VEHICLE_CONDITIONS,
  INSURANCE_STATUSES,
  BATTERY_CONDITIONS,
  TYRE_CONDITIONS,
} from "../../auctionData";
import { FormValues } from "../auctionSchema";

const toOptions = (values: string[]) =>
  values.map((v) => ({ value: v, label: v }));

export function Step3Specs({ form, description, setDescription }: any) {
  const {
    register,
    control,
    setValue,
    clearErrors,
    formState: { errors },
  } = form;
  const values = useWatch({ control }) as FormValues;

  const needsExpiry =
    values.insuranceStatus === "Active" || values.insuranceStatus === "Expired";

  const handleSelect = (name: keyof FormValues, item: any) => {
    const val = item?.value ?? "";
    setValue(name as any, val, { shouldDirty: true, shouldValidate: true });
    clearErrors(name as any);
    if (name === "insuranceStatus" && val === "No Insurance")
      setValue("insuranceExpiry", "");
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Combobox
        label="Fuel Type"
        data={toOptions(FUEL_TYPES)}
        value={
          toOptions(FUEL_TYPES).find((i) => i.value === values.fuelType) || null
        }
        onChange={(e: any) => handleSelect("fuelType", e)}
        error={errors.fuelType?.message}
      />
      <Combobox
        label="Transmission"
        data={toOptions(TRANSMISSIONS)}
        value={
          toOptions(TRANSMISSIONS).find(
            (i) => i.value === values.transmission,
          ) || null
        }
        onChange={(e: any) => handleSelect("transmission", e)}
        error={errors.transmission?.message}
      />
      <Combobox
        label="Ownership"
        data={toOptions(OWNERSHIPS)}
        value={
          toOptions(OWNERSHIPS).find((i) => i.value === values.ownership) ||
          null
        }
        onChange={(e: any) => handleSelect("ownership", e)}
        error={errors.ownership?.message}
      />

      <Input
        label="KM Driven"
        {...register("kmDriven")}
        error={errors.kmDriven?.message}
      />

      {/* Vehicle Color */}
      <Input
        label="Vehicle Color"
        placeholder="Pick or type #FF0000"
        maxLength={7}
        {...register("vehicleColor")}
        error={errors.vehicleColor?.message}
        suffix={
          <input
            type="color"
            aria-label="Pick vehicle color"
            className="size-6 cursor-pointer border-none bg-transparent"
            value={
              /^#[0-9A-F]{6}$/i.test(values.vehicleColor ?? "")
                ? values.vehicleColor
                : "#ffffff"
            }
            onChange={(event) =>
              setValue("vehicleColor", event.target.value, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          />
        }
      />

      <Input
        label="Engine Capacity"
        {...register("engineCapacity")}
        error={errors.engineCapacity?.message}
      />

      <Combobox
        label="Vehicle Condition"
        data={toOptions(VEHICLE_CONDITIONS)}
        value={
          toOptions(VEHICLE_CONDITIONS).find(
            (i) => i.value === values.vehicleCondition,
          ) || null
        }
        onChange={(e: any) => handleSelect("vehicleCondition", e)}
        error={errors.vehicleCondition?.message}
      />
      <Combobox
        label="Insurance Status"
        data={toOptions(INSURANCE_STATUSES)}
        value={
          toOptions(INSURANCE_STATUSES).find(
            (i) => i.value === values.insuranceStatus,
          ) || null
        }
        onChange={(e: any) => handleSelect("insuranceStatus", e)}
        error={errors.insuranceStatus?.message}
      />

      <DatePicker
        label="Insurance Expiry"
        disabled={!needsExpiry}
        options={{ dateFormat: "Y-m-d", disableMobile: true }}
        value={values.insuranceExpiry}
        onChange={(dates: Date[]) =>
          setValue(
            "insuranceExpiry",
            dates[0] ? dates[0].toISOString().split("T")[0] : "",
            { shouldDirty: true, shouldValidate: true },
          )
        }
        error={errors.insuranceExpiry?.message}
      />

      <Combobox
        label="Battery Condition"
        data={toOptions(BATTERY_CONDITIONS)}
        value={
          toOptions(BATTERY_CONDITIONS).find(
            (i) => i.value === values.batteryCondition,
          ) || null
        }
        onChange={(e: any) => handleSelect("batteryCondition", e)}
        error={errors.batteryCondition?.message}
      />
      <Combobox
        label="Tyre Condition"
        data={toOptions(TYRE_CONDITIONS)}
        value={
          toOptions(TYRE_CONDITIONS).find(
            (i) => i.value === values.tyreCondition,
          ) || null
        }
        onChange={(e: any) => handleSelect("tyreCondition", e)}
        error={errors.tyreCondition?.message}
      />

      {/* Vehicle Description (Restored) */}
      <div className="md:col-span-2">
        <DescriptionEditor value={description} onChange={setDescription} />
      </div>
    </div>
  );
}
