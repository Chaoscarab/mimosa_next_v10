import { z } from "zod"

const AdvancedKeywords = z.object({
    first_name: z.string().optional(),
    last_name: z.string().optional(),
    title: z.string().optional(),
    company: z.string().optional(),
    school: z.string().optional(),
})

export const CPeopleSearchformSchema = z.object({
    name: z.string(),
    keywords: z.string().optional(),
    industry: z.array(z.string()).optional(),
    location: z.array(z.string()).optional(),
    profile_language: z.array(z.string()).optional(),
    network_distance: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
    company: z.array(z.string()).optional(),
    past_company: z.array(z.string()).optional(),
    school: z.array(z.string()).optional(),
    service: z.array(z.string()).optional(),
    connection_of: z.array(z.string()).optional(),
    followers_of: z.array(z.string()).optional(),
    open_to: z.array(z.enum(["proBono", "boardMember"])).optional(),
    advanced_keywores: AdvancedKeywords.optional(),
})
