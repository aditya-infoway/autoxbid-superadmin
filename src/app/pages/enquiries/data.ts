export type Enquiry = {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: "new" | "resolved";
  created: string;
};

export const mapApiEnquiry = (a: any): Enquiry => ({
  id: String(a.enquiryId),
  name: a.name,
  email: a.email,
  topic: a.topic,
  message: a.message,
  status: a.status,
  created: a.created,
});
