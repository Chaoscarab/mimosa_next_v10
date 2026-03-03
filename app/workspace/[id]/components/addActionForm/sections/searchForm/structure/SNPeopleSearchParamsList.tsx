export interface GetParams {
        type: "UniqueParam" | "InExParam" | "StringsArrParam" | "BoolParam" | "StringParam" | "MinMaxArr"
        field: string,
        label: string,
        needs_id?: "LOCATION" | "INDUSTRY" | "SCHOOL" | "COMPANY" | "DEPARTMENT" | "JOB_TITLE" | "ACCOUNT_LISTS" | "LEAD_LISTS" | "PERSONA" | "PEOPLE" | "GROUPS"
        suggested?: boolean
    }

let SNPeopleSearchParamsList: GetParams[]  = [
    { type: 'UniqueParam', field: 'profile_language', label: "Profile language" },
    { type: 'UniqueParam', field: 'company_type', label: "Company type" },
    { type: 'UniqueParam', field: 'seniority', label: "Seniority" },
    { type: 'UniqueParam', field: 'network_distance', label: "Network distance" },
    { type: 'UniqueParam', field: 'company_headcount', label: "Company headcount" },
    { type: 'InExParam', field: 'location', label: 'Location', needs_id: 'LOCATION', suggested: true },
    { type: 'InExParam', field: 'industry', label: 'Industry', needs_id: 'INDUSTRY', suggested: true },
    { type: 'InExParam', field: 'school', label: 'School', needs_id: 'SCHOOL' },
    { type: 'InExParam', field: 'company', label: 'Company', needs_id: 'COMPANY' },
    { type: 'InExParam', field: 'company_location', label: 'Company location', needs_id: 'LOCATION' },
    { type: 'InExParam', field: 'past_company', label: 'Past company', needs_id: 'COMPANY' },
    { type: 'InExParam', field: 'function', label: 'Function', needs_id: 'DEPARTMENT' },
    { type: 'InExParam', field: 'role', label: 'Role', needs_id: 'JOB_TITLE' },
    { type: 'InExParam', field: 'past_role', label: 'Past role', needs_id: 'JOB_TITLE' },
    { type: 'InExParam', field: 'account_lists', label: 'Account lists', needs_id: 'ACCOUNT_LISTS' },
    { type: 'InExParam', field: 'lead_lists', label: 'Lead lists', needs_id: 'LEAD_LISTS' },
    { type: 'StringsArrParam', field: 'persona', label: 'Persona', needs_id: 'PERSONA' },
    { type: 'StringsArrParam', field: 'connection_of', label: 'Connection of', needs_id: 'PEOPLE' },
    { type: 'StringsArrParam', field: 'groups', label: 'Groups', needs_id: 'GROUPS' },
    { type: 'BoolParam', field: 'past_colleague', label: 'Past colleague' },
    { type: 'BoolParam', field: 'shared_experiences', label: 'Shared experiences' },
    { type: 'BoolParam', field: 'changed_jobs', label: 'Changed jobs' },
    { type: 'BoolParam', field: 'posted_on_linkedin', label: 'Posted on linkedin' },
    { type: 'BoolParam', field: 'mentionned_in_news', label: 'Mentionned in news' },
    { type: 'BoolParam', field: 'viewed_your_profile_recently', label: 'Viewed your profile recently' },
    { type: 'BoolParam', field: 'messaged_recently', label: 'Messaged recently' },
    { type: 'BoolParam', field: 'include_saved_leads', label: 'Include saved leads' },
    { type: 'BoolParam', field: 'include_saved_accounts', label: 'Include saved accounts' },
    { type: 'BoolParam', field: 'following_your_company', label: 'Following your company' },
    { type: 'BoolParam', field: 'viewed_your_profle_recently', label: 'Viewed your profle recently' },
    { type: 'StringParam', field: 'keywords', label: 'Keywords' },
    { type: 'StringParam', field: 'saved_search_id', label: 'Saved search id' },
    { type: 'StringParam', field: 'first_name', label: 'First name', suggested: true },
    { type: 'StringParam', field: 'last_name', label: 'Last name', suggested: true },
    { type: 'MinMaxArr', field: 'tenure_at_company', label: 'Tenure at company' },
    { type: 'MinMaxArr', field: 'tenure_at_role', label: 'Tenure at role' },
    { type: 'MinMaxArr', field: 'tenure', label: 'Tenure' },
];

export default SNPeopleSearchParamsList