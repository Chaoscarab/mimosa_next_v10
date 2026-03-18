import { z } from "zod"

const PostedByObject = z.object({
    member: z.array(z.string()).optional(),
    company: z.array(z.string()).optional(),
    me: z.boolean().optional(),
    first_connections: z.boolean().optional(),
    people_you_follow: z.boolean().optional(),
})

const MentioningObject = z.object({
    member: z.array(z.string()).optional(),
    company: z.array(z.string()).optional(),
})

const AuthorObject = z.object({
    member: z.array(z.string()).optional(),
    company: z.array(z.string()).optional(),
    keywords: z.string().optional(),
})

export const CPostSearchformSchema = z.object({
    name: z.string(),
    keywords: z.string().optional(),
    sord_by: z.enum(["relevance", "date"]).optional(),
    date_posted: z.enum(["past_day", "past_week", "past_month"]).optional(),
    content_type: z.enum(["videos", "images", "live_videos", "collaborative_articles", "documents"]).optional(),
    posted_by: PostedByObject.optional(),
    mentioning: MentioningObject.optional(),
    author: AuthorObject.optional(),
})
