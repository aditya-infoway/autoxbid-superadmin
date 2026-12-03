import { UseFormReturn, useWatch } from "react-hook-form";
import { Input, Textarea } from "@/components/ui";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { DatePicker } from "@/components/shared/form/Datepicker";
import { AUCTION_TYPES, YES_NO } from "../../auctionData";
import { FormValues } from "../auctionSchema";
import dayjs from "dayjs";

const toOptions = (values: string[]) =>
  values.map((v) => ({ value: v, label: v }));

export function Step8Schedule({ form }: { form: UseFormReturn<FormValues> }) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form;
  const values = useWatch({ control }) as FormValues;
  const extensionOn = values.autoExtension === "Yes";

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Combobox
        label="Auction Type"
        data={toOptions(AUCTION_TYPES)}
        value={
          toOptions(AUCTION_TYPES).find(
            (i) => i.value === values.auctionType,
          ) || null
        }
        onChange={(e: any) => setValue("auctionType", e?.value ?? "")}
        error={errors.auctionType?.message}
      />
      <Combobox
        label="Auto Extension"
        data={toOptions(YES_NO)}
        value={
          toOptions(YES_NO).find((i) => i.value === values.autoExtension) ||
          null
        }
        onChange={(e: any) => {
          const val = e?.value ?? "";
          setValue("autoExtension", val);
          if (val !== "Yes") {
            setValue("extensionMinutes", "");
            setValue("maxExtensions", "");
          }
        }}
        error={errors.autoExtension?.message}
      />

      <DatePicker
        label="Auction Start"
        options={{ enableTime: true, dateFormat: "Y-m-d H:i" }}
        value={values.auctionStart}
        onChange={(d: Date[]) =>
          setValue(
            "auctionStart",
            d[0] ? dayjs(d[0]).format("YYYY-MM-DD HH:mm") : "",
          )
        }
        error={errors.auctionStart?.message}
      />
      <DatePicker
        label="Auction End"
        options={{ enableTime: true, dateFormat: "Y-m-d H:i" }}
        value={values.auctionEnd}
        onChange={(d: Date[]) =>
          setValue(
            "auctionEnd",
            d[0] ? dayjs(d[0]).format("YYYY-MM-DD HH:mm") : "",
          )
        }
        error={errors.auctionEnd?.message}
      />

      <Input
        label="Extension Duration (Mins)"
        disabled={!extensionOn}
        {...register("extensionMinutes")}
        error={errors.extensionMinutes?.message}
      />
      <Input
        label="Max Extensions"
        disabled={!extensionOn}
        {...register("maxExtensions")}
        error={errors.maxExtensions?.message}
      />

      <div className="md:col-span-2">
        <Textarea
          label="Terms & Conditions"
          rows={4}
          {...register("terms")}
          error={errors.terms?.message}
        />
      </div>
    </div>
  );
}
