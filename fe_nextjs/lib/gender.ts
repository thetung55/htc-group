export const GENDERS = [
  { value: "Male", label: "Nam" },
  { value: "Female", label: "Nữ" },
  { value: "Other", label: "Khác" },
];

export const genderLabel = (value: string | null | undefined) =>
  value ? GENDERS.find((g) => g.value === value)?.label ?? value : null;
