import { z } from "zod"

const SeniorityType = z.enum([
  "owner/partner",
  "cxo",
  "vice_president",
  "director",
  "experienced_manager",
  "entry_level_manager",
  "strategic",
  "senior",
  "entry_level",
  "in_training",
])

const CompanyType = z.enum([
  "public_company",
  "privately_held",
  "non_profit",
  "educational_institution",
  "partnership",
  "self_employed",
  "self_owned",
  "government_agency",
])

const minTenure = z.union([z.literal(0), z.literal(1), z.literal(3), z.literal(6), z.literal(10)])
const maxTenure = z.union([z.literal(1), z.literal(2), z.literal(5), z.literal(10)])
const minHeadcount = z.union([z.literal(1), z.literal(11), z.literal(51), z.literal(201), z.literal(501), z.literal(1001), z.literal(5001), z.literal(10001)])
const maxHeadcount = z.union([z.literal(10), z.literal(50), z.literal(200), z.literal(500), z.literal(1000), z.literal(5000), z.literal(10000)])

// Define paramObj schema matching the TypeScript interface
const paramObj = z.object({
  id: z.string(),
  label: z.string(),
})

export const SNPeopleSearchformSchema = z.object({
  name: z.string(),
  keywords: z.string().optional(),
  saved_search_id: z.string().optional(),
  location: z.object({
    include: z.array(paramObj).optional(),
    exclude: z.array(paramObj).optional(),
  }).optional(),
  industry: z.object({
    include: z.array(paramObj).optional(),
    exclude: z.array(paramObj).optional(),
  }).optional(),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  tenure: z.array(z.object({
    min: minTenure.optional(),
    max: maxTenure.optional(),
  })).optional(),
  groups: z.array(paramObj).optional(),
  school: z.object({
    include: z.array(paramObj).optional(),
    exclude: z.array(paramObj).optional(),
  }).optional(),
  profile_language: z.array(z.string()).optional(),
  company: z.object({
    include: z.array(paramObj).optional(),
    exclude: z.array(paramObj).optional(),
  }).optional(),
  company_headcount: z.array(z.object({
    min: minHeadcount.optional(),
    max: maxHeadcount.optional(),
  })).optional(),
  company_type: z.array(CompanyType).optional(),
  company_location: z.object({
    include: z.array(paramObj).optional(),
    exclude: z.array(paramObj).optional(),
  }).optional(),
  tenure_at_company: z.array(z.object({
    min: minTenure.optional(),
    max: maxTenure.optional(),
  })).optional(),
  past_company: z.object({
    include: z.array(paramObj).optional(),
    exclude: z.array(paramObj).optional(),
  }).optional(),
  function: z.object({
    include: z.array(paramObj).optional(),
    exclude: z.array(paramObj).optional(),
  }).optional(),
  role: z.object({
    include: z.array(paramObj).optional(),
    exclude: z.array(paramObj).optional(),
  }).optional(),
  tenure_at_role: z.array(z.object({
    min: minTenure.optional(),
    max: maxTenure.optional(),
  })).optional(),
  seniority: z.object({
    include: z.array(SeniorityType).optional(),
    exclude: z.array(SeniorityType).optional(),
  }).optional(),
  past_role: z.object({
    include: z.array(paramObj).optional(),
    exclude: z.array(paramObj).optional(),
  }).optional(),
  following_your_company: z.boolean().optional(),
  network_distance: z.array(z.union([z.literal(1), z.literal(2), z.literal(3), z.literal("GROUP")])).optional(),
  connection_of: z.array(paramObj).optional(),
  past_colleague: z.boolean().optional(),
  shared_experiences: z.boolean().optional(),
  changed_jobs: z.boolean().optional(),
  posted_on_linkedin: z.boolean().optional(),
  mentionned_in_news: z.boolean().optional(),
  persona: z.array(paramObj).optional(),
  account_lists: z.object({
    include: z.array(paramObj).optional(),
    exclude: z.array(paramObj).optional(),
  }).optional(),
  lead_lists: z.object({
    include: z.array(paramObj).optional(),
    exclude: z.array(paramObj).optional(),
  }).optional(),
  viewed_your_profile_recently: z.boolean().optional(),
  messaged_recently: z.boolean().optional(),
  include_saved_leads: z.boolean().optional(),
  include_saved_accounts: z.boolean().optional(),
  cursor: z.string().optional(),
})


