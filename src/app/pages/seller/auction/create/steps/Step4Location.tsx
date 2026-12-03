import { UseFormReturn, useWatch } from "react-hook-form";
import { Input, Textarea } from "@/components/ui";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { DatePicker } from "@/components/shared/form/Datepicker";
import { YES_NO } from "../../auctionData";
import { State, City } from "country-state-city";
import { FormValues } from "../auctionSchema";

const toOptions = (values: string[]) =>
  values.map((v) => ({ value: v, label: v }));
const YARD_STATES = State.getStatesOfCountry("IN").map((s) => ({
  value: s.isoCode,
  label: s.name,
}));

export function Step4Location({ form }: { form: UseFormReturn<FormValues> }) {
  const {
    register,
    control,
    setValue,
    clearErrors,
    formState: { errors },
  } = form;
  const values = useWatch({ control }) as FormValues;

  const inspectionOn = values.inspectionAvailable === "Yes";
  const yardCities = values.yardState
    ? City.getCitiesOfState("IN", values.yardState).map((c) => ({
        value: c.name,
        label: c.name,
      }))
    : [];

  const handleSelect = (
    name: keyof FormValues,
    item: any,
    clearFields: string[] = [],
  ) => {
    const val = item?.value ?? "";
    setValue(name as any, val, { shouldDirty: true, shouldValidate: true });
    clearErrors(name as any);
    clearFields.forEach((f) => setValue(f as any, "", { shouldDirty: true }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Combobox
        label="Yard State"
        data={YARD_STATES}
        value={YARD_STATES.find((i) => i.value === values.yardState) || null}
        onChange={(e: any) => handleSelect("yardState", e, ["yardCity"])}
        error={errors.yardState?.message}
      />
      <Combobox
        label="Yard City"
        data={yardCities}
        disabled={!values.yardState}
        value={yardCities.find((i) => i.value === values.yardCity) || null}
        onChange={(e: any) => handleSelect("yardCity", e)}
        error={errors.yardCity?.message}
      />

      <Input
        label="Yard Name"
        {...register("yardName")}
        error={errors.yardName?.message}
      />
      <Input
        label="Yard Contact Person"
        {...register("yardContactPerson")}
        error={errors.yardContactPerson?.message}
      />
      <div className="md:col-span-2">
        <Textarea
          label="Yard Address"
          {...register("yardAddress")}
          error={errors.yardAddress?.message}
        />
      </div>
      <Input
        label="Yard Contact Number"
        {...register("yardContactNumber")}
        error={errors.yardContactNumber?.message}
      />

      <Combobox
        label="Inspection Available"
        data={toOptions(YES_NO)}
        value={
          toOptions(YES_NO).find(
            (i) => i.value === values.inspectionAvailable,
          ) || null
        }
        onChange={(e: any) =>
          handleSelect("inspectionAvailable", e, [
            "inspectionStartDate",
            "inspectionEndDate",
            "inspectionFrom",
            "inspectionTo",
          ])
        }
        error={errors.inspectionAvailable?.message}
      />

      <DatePicker
        label="Inspection Start Date"
        disabled={!inspectionOn}
        options={{ dateFormat: "Y-m-d" }}
        value={values.inspectionStartDate}
        onChange={(d: Date[]) =>
          setValue(
            "inspectionStartDate",
            d[0] ? d[0].toISOString().split("T")[0] : "",
          )
        }
        error={errors.inspectionStartDate?.message}
      />
      <DatePicker
        label="Inspection End Date"
        disabled={!inspectionOn}
        options={{ dateFormat: "Y-m-d" }}
        value={values.inspectionEndDate}
        onChange={(d: Date[]) =>
          setValue(
            "inspectionEndDate",
            d[0] ? d[0].toISOString().split("T")[0] : "",
          )
        }
        error={errors.inspectionEndDate?.message}
      />

      {/* Time only pickers */}
      <DatePicker
        label="Timing From"
        disabled={!inspectionOn}
        options={{ enableTime: true, noCalendar: true, dateFormat: "H:i" }}
        value={values.inspectionFrom}
        onChange={(d: Date[]) =>
          setValue(
            "inspectionFrom",
            d[0] ? d[0].toTimeString().slice(0, 5) : "",
          )
        }
        error={errors.inspectionFrom?.message}
      />
      <DatePicker
        label="Timing To"
        disabled={!inspectionOn}
        options={{ enableTime: true, noCalendar: true, dateFormat: "H:i" }}
        value={values.inspectionTo}
        onChange={(d: Date[]) =>
          setValue("inspectionTo", d[0] ? d[0].toTimeString().slice(0, 5) : "")
        }
        error={errors.inspectionTo?.message}
      />
    </div>
  );
}
