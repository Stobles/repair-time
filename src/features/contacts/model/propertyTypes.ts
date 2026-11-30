export const unspecifiedPropertyTypeId = "__unspecified__";

export const activePropertyTypeFilter = {
  id: { _neq: unspecifiedPropertyTypeId },
  is_active: { _eq: true },
};
