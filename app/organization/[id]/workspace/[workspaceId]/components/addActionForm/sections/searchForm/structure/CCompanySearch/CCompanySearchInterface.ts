
type paramObj = { id: string, label: string };

export interface BodyParamsCCompanySearch {
    name: string;
    keywords?: string;
    location?: paramObj[];       // retrieve search parameter type LOCATION
    industry?: paramObj[];       // retrieve search parameter type INDUSTRY
    company_headcount?: { min?: number; max?: number }[];
    has_job_offers?: boolean;
}
