import { z } from "zod";

/** Same rule as the API: at least 8 characters, up to 72 UTF-8 bytes. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX_BYTES = 72;

export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN, `Mật khẩu tối thiểu ${PASSWORD_MIN} ký tự`)
  .refine(
    (password) => new TextEncoder().encode(password).length <= PASSWORD_MAX_BYTES,
    `Mật khẩu tối đa ${PASSWORD_MAX_BYTES} byte UTF-8`,
  );
