


type PostedByObject = {
    member?: string[]; //needs id
    company?: string[]; // needs id
    me?: boolean;
    first_connections?: boolean;
    people_you_follow?: boolean;
}

type MentioningObject = {
    member?: string[]; //needs id
    company?: string[];//needs id
}

type AuthorObject = {
    member?: string[]; //needs id
    company?: string[]; //needs id
    keywords?: string;
}

export interface BodyParamsCPostSearch{
    name: string;
    keywords?: string;
    sord_by?: "relevance" | "date";
    date_posted?: "past_day" | "past_week" | "past_month";
    content_type?: "videos" | "images" | "live_videos" | "collaborative_articles" | "documents";
    posted_by?: PostedByObject;
    mentioning?: MentioningObject;
    author?: AuthorObject;
}