export const getCompanyId = (): number | null => {
  try {
    const id = Number(localStorage.getItem("companyId"));
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
};