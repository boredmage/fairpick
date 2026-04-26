import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email();
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters");

export const signupSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
});

export const createGroupSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
});

export const updateGroupSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    pickingOpen: z.boolean().optional(),
    showMembers: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "No changes" });

export const addMemberSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
});

export const pickSchema = z.object({
  number: z.coerce.number().int().min(1).max(200),
});
