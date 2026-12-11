import { UseFormReturn, useWatch } from "react-hook-form";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { FormValues } from "../auctionSchema";
// import { AUCTION_STATUS_LABELS } from "../../auctionData";
import { Input, Checkbox } from "@/components/ui";

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "upcoming", label: "Upcoming" },
  { value: "live", label: "Live" },
];

export function Step9Review({
  form,
  auctionNo,
  showPreview,
  selectedCompany,
}: {
  form: UseFormReturn<FormValues>;
  auctionNo: string;
  showPreview?: boolean;
  selectedCompany?: any; // Passing from parent
}) {
  const { control, setValue } = form;
  const values = useWatch({ control }) as FormValues;

  const summary = [
    {
      title: "Company",
      rows: [
        ["Company", selectedCompany?.companyName],
        ["Contact Person", selectedCompany?.contactName],
        ["Contact Email", selectedCompany?.contactEmail],
        ["Contact Number", selectedCompany?.contactMobile],
      ],
    },
    {
      title: "Vehicle",
      rows: [
        ["Category", values.category],
        ["Brand", values.brand],
        ["Model", values.model],
        ["Year", values.year],
        ["Registration No.", values.registrationNo],
        ["Registration State", values.registrationState],
        ["Chassis No.", values.chassisNo],
        ["Engine No.", values.engineNo],
      ],
    },
    {
      title: "Specifications",
      rows: [
        ["Fuel Type", values.fuelType],
        ["Transmission", values.transmission],
        ["Ownership", values.ownership],
        ["KM Driven", values.kmDriven],
        ["Condition", values.vehicleCondition],
        ["Insurance", values.insuranceStatus],
      ],
    },
    {
      title: "Location & Inspection",
      rows: [
        ["Yard", values.yardName],
        ["City", values.yardCity],
        ["State", values.yardState],
        ["Inspection", values.inspectionAvailable],
        [
          "Inspection Dates",
          values.inspectionAvailable === "Yes"
            ? `${values.inspectionStartDate} to ${values.inspectionEndDate}`
            : undefined,
        ],
      ],
    },
    {
      title: "Pricing",
      rows: [
        [
          "Starting Bid",
          values.startingBid ? `Rs ${values.startingBid}` : undefined,
        ],
        [
          "Reserve Price",
          values.reservePrice ? `Rs ${values.reservePrice}` : undefined,
        ],
        [
          "Bid Increment",
          values.bidIncrement ? `Rs ${values.bidIncrement}` : undefined,
        ],
        [
          "Security Deposit",
          values.securityDeposit ? `Rs ${values.securityDeposit}` : undefined,
        ],
        ["Buyer Fee", values.buyerFee ? `Rs ${values.buyerFee}` : undefined],
        ["GST", values.gstRate ? `${values.gstRate}%` : undefined],
      ],
    },
    {
      title: "Schedule",
      rows: [
        ["Auction Type", values.auctionType],
        ["Start", values.auctionStart],
        ["End", values.auctionEnd],
        ["Auto Extension", values.autoExtension],
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Input
          label="Auction ID"
          value={auctionNo}
          description="Auto generated"
          readOnly
        />

        {/* 🟢 ADDED STATUS DROPDOWN HERE */}
        <Combobox
          label="Auction Status"
          data={STATUS_OPTIONS}
          displayField="label"
          value={
            STATUS_OPTIONS.find((o) => o.value === values.status) ||
            STATUS_OPTIONS[0]
          }
          onChange={(e: any) => setValue("status", e?.value ?? "draft")}
        />
      </div>

      <Checkbox
        label="Sponsor this auction (show in featured spotlight card)"
        checked={!!values.isSponsored}
        onChange={(e) => setValue("isSponsored", e.target.checked)}
      />

      {showPreview && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {summary.map((section) => (
            <div
              key={section.title}
              className="dark:border-dark-500 rounded-lg border border-gray-200 p-4"
            >
              <h4 className="dark:text-dark-100 mb-3 font-medium text-gray-800">
                {section.title}
              </h4>
              <dl className="space-y-1.5 text-sm">
                {section.rows.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4">
                    <dt className="dark:text-dark-300 text-gray-500">
                      {label}
                    </dt>
                    <dd className="dark:text-dark-100 text-right font-medium text-gray-800">
                      {value || "-"}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
