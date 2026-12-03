import { useState, useEffect } from "react";
import { UseFormReturn, useWatch } from "react-hook-form";
import { Input } from "@/components/ui";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { Get } from "@/ApiHelper";
import { getCompanyId } from "@/app/pages/master/shared/company";
import { State } from "country-state-city";
import { FormValues } from "../auctionSchema";

const STATE_OPTIONS = State.getStatesOfCountry("IN").map((item) => ({
  value: item.name,
  label: item.name,
}));

export function Step2Vehicle({ form }: { form: UseFormReturn<FormValues> }) {
  const {
    register,
    control,
    setValue,
    clearErrors,
    formState: { errors },
  } = form;
  const values = useWatch({ control }) as FormValues;

  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [years, setYears] = useState<any[]>([]); // <-- Added State for Years

  // 1. Fetch Categories on mount
  useEffect(() => {
    const fetchCategories = async () => {
      const res = await Get(
        "master/category/list",
        { companyId: getCompanyId() },
        false,
      );
      if (res.data?.success) setCategories(res.data.data || []);
    };
    fetchCategories();
  }, []);

  // 2. Fetch Brands when Category changes
  useEffect(() => {
    let isMounted = true;

    const fetchBrands = async () => {
      // Handle the "no category" case inside the async function
      if (!values.category) {
        if (isMounted) {
          setBrands([]);
          setModels([]);
          setYears([]);
        }
        return;
      }

      const catId = categories.find(
        (c) => c.categoryName === values.category,
      )?.categoryId;
      if (!catId) return;

      const res = await Get(
        "master/brand/list",
        { companyId: getCompanyId(), categoryId: catId },
        false,
      );
      if (res.data?.success && isMounted) {
        setBrands(res.data.data || []);
        // Optionally clear deeper levels here as well
        setModels([]);
        setYears([]);
      }
    };

    fetchBrands();

    return () => {
      isMounted = false;
    };
  }, [values.category, categories]);

  // 3. Fetch Models when Brand changes
  useEffect(() => {
    let isMounted = true;

    const fetchModels = async () => {
      if (!values.brand) {
        if (isMounted) {
          setModels([]);
          setYears([]);
        }
        return;
      }

      const brandId = brands.find((b) => b.brandName === values.brand)?.brandId;
      if (!brandId) return;

      const res = await Get(
        "master/model/list",
        { companyId: getCompanyId(), brandId },
        false,
      );
      if (res.data?.success && isMounted) {
        setModels(res.data.data || []);
        setYears([]); // Clear years when models change
      }
    };

    fetchModels();

    return () => {
      isMounted = false;
    };
  }, [values.brand, brands]);

  // 4. Fetch Years when Model changes
  useEffect(() => {
    let isMounted = true;

    const fetchYears = async () => {
      if (!values.model) {
        if (isMounted) setYears([]);
        return;
      }

      const modelId = models.find((m) => m.modelName === values.model)?.modelId;
      if (!modelId) return;

      const res = await Get(
        "master/year/list",
        { companyId: getCompanyId(), modelId },
        false,
      );
      if (res.data?.success && isMounted) {
        setYears(res.data.data || []);
      }
    };

    fetchYears();

    return () => {
      isMounted = false;
    };
  }, [values.model, models]);

  const handleSelect = (
    name: keyof FormValues,
    item: any,
    valueKey: string,
    clearFields: string[] = [],
  ) => {
    const val = item?.[valueKey] ?? "";
    setValue(name as any, val, { shouldDirty: true, shouldValidate: true });
    clearErrors(name as any);
    clearFields.forEach((f) => setValue(f as any, "", { shouldDirty: true }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Combobox
        label={
          <span>
            Category <span className="text-error">*</span>
          </span>
        }
        data={categories}
        displayField="categoryName"
        value={
          categories.find((i) => i.categoryName === values.category) || null
        }
        onChange={(e: any) =>
          handleSelect("category", e, "categoryName", [
            "brand",
            "model",
            "year",
          ])
        }
        error={errors.category?.message}
      />

      <Combobox
        label={
          <span>
            Brand <span className="text-error">*</span>
          </span>
        }
        data={brands}
        displayField="brandName"
        disabled={!values.category}
        value={brands.find((i) => i.brandName === values.brand) || null}
        onChange={(e: any) =>
          handleSelect("brand", e, "brandName", ["model", "year"])
        }
        error={errors.brand?.message}
      />

      <Combobox
        label={
          <span>
            Model <span className="text-error">*</span>
          </span>
        }
        data={models}
        displayField="modelName"
        disabled={!values.brand}
        value={models.find((i) => i.modelName === values.model) || null}
        onChange={(e: any) => handleSelect("model", e, "modelName", ["year"])}
        error={errors.model?.message}
      />

      {/* Dynamic Year Dropdown */}
      <Combobox
        label={
          <span>
            Year <span className="text-error">*</span>
          </span>
        }
        data={years}
        displayField="year" // Assuming the API returns { year: "2024" }
        disabled={!values.model}
        value={years.find((i) => String(i.year) === values.year) || null}
        onChange={(e: any) =>
          setValue("year", String(e?.year ?? ""), {
            shouldDirty: true,
            shouldValidate: true,
          })
        }
        error={errors.year?.message}
      />

      <Input
        label={
          <span>
            Registration No. <span className="text-error">*</span>
          </span>
        }
        {...register("registrationNo")}
        error={errors.registrationNo?.message}
      />
      <Combobox
        label={
          <span>
            Registration State <span className="text-error">*</span>
          </span>
        }
        data={STATE_OPTIONS}
        value={
          STATE_OPTIONS.find((i) => i.value === values.registrationState) ||
          null
        }
        onChange={(e: any) => setValue("registrationState", e?.value ?? "")}
        error={errors.registrationState?.message}
      />

      <Input
        label={
          <span>
            RTO Code <span className="text-error">*</span>
          </span>
        }
        {...register("rtoCode")}
        error={errors.rtoCode?.message}
      />
      <Input
        label={
          <span>
            Chassis No. <span className="text-error">*</span>
          </span>
        }
        {...register("chassisNo")}
        error={errors.chassisNo?.message}
      />
      <Input
        label={
          <span>
            Engine No. <span className="text-error">*</span>
          </span>
        }
        {...register("engineNo")}
        error={errors.engineNo?.message}
      />
    </div>
  );
}
