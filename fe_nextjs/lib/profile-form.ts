import type { UpdateUserRequest } from "@/types/user";

/** Profile form values: every input gives a string ("" when empty). */
export type ProfileFormValues = {
  fullName?: string;
  phoneNumber?: string;
  gender?: string;
  dateOfBirth?: string;
  address?: string;
};

const clean = (v: string | null | undefined) => {
  const t = v?.trim();
  return t ? t : undefined;
};

/**
 * Body of PUT /api/users/{id} and PUT /api/auth/profile. Empty inputs are sent as "not set": the API
 * rejects "" for phone / name / date. The API replaces every field, so keep values the form does not show
 * (avatarUrl) by passing them in `keep`.
 */
export function toUpdateUserRequest(form: ProfileFormValues, keep: Pick<UpdateUserRequest, "avatarUrl"> = {}): UpdateUserRequest {
  return {
    fullName: clean(form.fullName),
    phoneNumber: clean(form.phoneNumber),
    gender: clean(form.gender),
    dateOfBirth: clean(form.dateOfBirth),
    address: clean(form.address),
    avatarUrl: clean(keep.avatarUrl),
  };
}
