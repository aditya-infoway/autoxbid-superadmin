import { UseFormReturn, useWatch } from "react-hook-form";
import { Input } from "@/components/ui";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { GST_RATES, PAYMENT_DEADLINES } from "../../auctionData";
import { FormValues } from "../auctionSchema";

const toOptions = (values: string[]) =>
  values.map((v) => ({ value: v, label: v }));

export function Step7Pricing({ form }: { form: UseFormReturn<FormValues> }) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form;
  const values = useWatch({ control }) as FormValues;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Input
        label="Starting Bid Amount"
        {...register("startingBid")}
        error={errors.startingBid?.message}
      />
      <Input
        label="Reserve Price"
        {...register("reservePrice")}
        error={errors.reservePrice?.message}
      />
      <Input
        label="Bid Increment"
        {...register("bidIncrement")}
        error={errors.bidIncrement?.message}
      />
      <Input
        label="Security Deposit (EMD)"
        {...register("securityDeposit")}
        error={errors.securityDeposit?.message}
      />
      <Input
        label="Buyer Fee"
        {...register("buyerFee")}
        error={errors.buyerFee?.message}
      />

      <Combobox
        label="Applicable GST"
        data={toOptions(GST_RATES)}
        value={
          toOptions(GST_RATES).find((i) => i.value === values.gstRate) || null
        }
        onChange={(e: any) => setValue("gstRate", e?.value ?? "")}
        error={errors.gstRate?.message}
      />
      <Combobox
        label="Payment Deadline"
        data={toOptions(PAYMENT_DEADLINES)}
        value={
          toOptions(PAYMENT_DEADLINES).find(
            (i) => i.value === values.paymentDeadline,
          ) || null
        }
        onChange={(e: any) => setValue("paymentDeadline", e?.value ?? "")}
        error={errors.paymentDeadline?.message}
      />
    </div>
  );
}
