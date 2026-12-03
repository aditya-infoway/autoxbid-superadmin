import { useState, useEffect } from "react";
import { UseFormReturn, useWatch } from "react-hook-form";
import { Input } from "@/components/ui";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { Get, toasterrormsg } from "@/ApiHelper";
import { getCompanyId } from "@/app/pages/master/shared/company"; // Assuming this is where your helper is
import { FormValues } from "../auctionSchema";

export function Step1Company({ form }: { form: UseFormReturn<FormValues> }) {
  const { control, setValue, clearErrors, formState: { errors } } = form;
  const sellerId = useWatch({ control, name: "sellerId" });
  
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch sellers on mount
  useEffect(() => {
    const fetchSellers = async () => {
      try {
        const companyId = getCompanyId();
        const res = await Get("master/seller/list", { companyId }, false);
        if (res.data?.success) {
          setCompanies(res.data.data || []);
        }
      } catch {
        toasterrormsg("Failed to load companies.");
      } finally {
        setLoading(false);
      }
    };
    fetchSellers();
  }, []);

  const selectedCompany = companies.find((item) => String(item.sellerId) === sellerId) || null;

  const handleSelect = (item: any) => {
    setValue("sellerId", item?.sellerId ? String(item.sellerId) : "", { shouldDirty: true, shouldValidate: true });
    clearErrors("sellerId");
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <Combobox
          label={<span>Company <span className="text-error">*</span></span>}
          data={companies}
          displayField="companyName"
          searchFields={["companyName", "sellerCode"]}
          placeholder={loading ? "Loading companies..." : "Select Company"}
          disabled={loading}
          value={selectedCompany}
          onChange={handleSelect}
          error={errors.sellerId?.message}
        />
      </div>
      
      {/* Auto-filled read-only fields */}
      {[
        { label: "Company ID", value: selectedCompany?.sellerId },
        { label: "Company Code", value: selectedCompany?.sellerCode },
        { label: "Company Name", value: selectedCompany?.companyName },
        { label: "Contact Person", value: selectedCompany?.contactName },
        { label: "Contact Email", value: selectedCompany?.contactEmail },
        { label: "Contact Number", value: selectedCompany?.contactMobile },
      ].map((item) => (
        <Input key={item.label} label={item.label} value={item.value ?? ""} readOnly placeholder="Auto fill" />
      ))}
    </div>
  );
}