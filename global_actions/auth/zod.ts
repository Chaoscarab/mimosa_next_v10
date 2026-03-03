import { z } from 'zod'

// Helper for email validation
const emailSchema = z.string().refine((val) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(val)
}, "Invalid email")

export const signInSchema = z.object({
  email: z.string().min(1, "Email is required").and(emailSchema),

  password: z.string()
    .min(1, "Password is required")
    .min(8, "Password must be more than 8 characters")
    .max(32, "Password must be less than 32 characters"),
})



const SignupFormSchema = z.object({
  firstName: z.string()
    .min(1, "First name is required")
    .max(32, "First name must be less than 32 characters"),

  lastName: z.string()
    .min(1, "Last name is required")
    .max(32, "Last name must be less than 32 characters"),

  email: z.string().min(1, "Email is required").and(emailSchema),

  emailConfirmation: z.string().min(1, "Email confirmation is required").and(emailSchema),

  password: z.string()
    .min(1, "Password is required")
    .min(8, "Password must be more than 8 characters")
    .max(32, "Password must be less than 32 characters"),

  passwordConfirmation: z.string()
    .min(1, "Password confirmation is required")
    .min(8, "Password must be more than 8 characters")
    .max(32, "Password must be less than 32 characters"),

  referralCode: z.string()
    .min(1, "Referral code is required")
    .min(8, "Referral code must be more than 8 characters")
    .max(32, "Referral code must be less than 32 characters"),
}).refine((data) => data.email === data.emailConfirmation, {
  message: "Emails do not match",
  path: ["emailConfirmation"],
}).refine((data) => data.password === data.passwordConfirmation, {
  message: "Passwords do not match",
  path: ["passwordConfirmation"],
})

export { SignupFormSchema }
