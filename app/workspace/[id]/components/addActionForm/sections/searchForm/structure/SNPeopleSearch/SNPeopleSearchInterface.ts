type SeniorityType = "owner/partner" | "cxo" | "vice_president" | "director"
                    | "experienced_manager" | "entry_level_manager" | "strategic" | "senior"
                    | "entry_level" | "in_training";

type CompanyType = "public_company" | "privately_held" | "non_profit"
                    | "educational_institution" | "partnership" | "self_employed"
                    | "self_owned" | "government_agency"

type paramObj = {  id: string, label: string};

export interface BodyParamsSalesNavigatorPeople{
    name: string;
    keywords?: string;
    saved_search_id?: string;
    location?: { include?: paramObj[], exclude?: paramObj[] };          // retrieve search parameter type LOCATION
    industry?: { include?: paramObj[], exclude?: paramObj[] };          // retrieve search parameter type INDUSTRY
    first_name?: string;
    last_name?: string;
    tenure?: { min?: 0|1|3|6|10; max?: 1|2|5|10 }[];
    groups?: paramObj[];                                              // retrieve search parameter type GROUPS
    school?: { include?: paramObj[], exclude?: paramObj[] };            // retrieve search parameter type SCHOOL 
    profile_language?: string[];// ISO 639-1 language codes.
    company?: { include?: paramObj[], exclude?: paramObj[] };           // retrieve search parameter type COMPANY 
    company_headcount?: { min?: 1|11|51|201|501|1001|5001|10001; max?: 10|50|200|500|1000|5000|10000 }[];
    company_type?: CompanyType[];
    company_location?: { include?: paramObj[], exclude?: paramObj[] };  // retrieve search parameter type LOCATION
    tenure_at_company?: { min?: 0|1|3|6|10; max?: 1|2|5|10 }[];
    past_company?: { include?: paramObj[], exclude?: paramObj[] };      // retrieve search parameter type COMPANY
    function?: { include?: paramObj[], exclude?: paramObj[] };          // retrieve search parameter type DEPARTMENT
    role?: { include?: paramObj[], exclude?: paramObj[] };              // retrieve search parameter type JOB_TITLE
    tenure_at_role?: { min?: 0|1|3|6|10; max?: 1|2|5|10 }[];
    seniority?: { include?: SeniorityType[], exclude?: SeniorityType[] };
    past_role?: { include?: paramObj[], exclude?: paramObj[] };         // retrieve search parameter type JOB_TITLE
    following_your_company?: boolean;
    network_distance?: (1 | 2 | 3 | "GROUP")[] ;
    connection_of?: paramObj[];                                       // retrieve search parameter type PEOPLE
    past_colleague?: boolean;
    shared_experiences?: boolean;
    changed_jobs?: boolean;
    posted_on_linkedin?: boolean;
    mentionned_in_news?: boolean;
    persona?: paramObj[];                                          // retrieve search parameter type PERSONA 
    account_lists?: {include?: paramObj[], exclude?: paramObj[] };      // retrieve search parameter type ACCOUNT_LISTS
    lead_lists?: {include?: paramObj[], exclude?: paramObj[] };         // retrieve search parameter type LEAD_LISTS
    viewed_your_profile_recently?: boolean;
    messaged_recently?: boolean;
    include_saved_leads?: boolean;
    include_saved_accounts?: boolean;
    cursor?: string;
}