import { z } from "zod"

export const CCompanySearchformSchema = z.object({
    name: z.string(),
    keywords: z.string().optional(),
    location: z.array(z.string()).optional(),
    industry: z.array(z.string()).optional(),
    company_headcount: z.array(z.object({
        min: z.number().optional(),
        max: z.number().optional(),
    })).optional(),
    has_job_offers: z.boolean().optional(),
})
