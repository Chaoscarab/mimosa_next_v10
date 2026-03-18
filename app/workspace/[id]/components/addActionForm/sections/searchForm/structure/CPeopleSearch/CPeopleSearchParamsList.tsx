export interface GetParams {
        type: "UniqueParam" | "InExParam" | "StringsArrParam" | "BoolParam" | "StringParam" | "MinMaxArr"
        field: string,
        label: string,
        needs_id?: "LOCATION" | "INDUSTRY" | "SCHOOL" | "COMPANY" | "DEPARTMENT" | "JOB_TITLE" | "ACCOUNT_LISTS" | "LEAD_LISTS" | "PERSONA" | "PEOPLE" | "GROUPS" | "SERVICE"
        suggested?: boolean
    }

let CPeopleSearchParamsList: GetParams[]  = [
    { type: 'UniqueParam', field: 'profile_language', label: "Profile language" },
    { type: 'UniqueParam', field: 'classic_network_distance', label: "Network distance" },
    { type: 'UniqueParam', field: 'open_to', label: 'Open to' },
    { type: 'UniqueParam', field: 'advanced_keywords', label: 'Advanced keywords' },
    { type: 'StringsArrParam', field: 'location', label: 'Location', needs_id: 'LOCATION', suggested: true },
    { type: 'StringsArrParam', field: 'industry', label: 'Industry', needs_id: 'INDUSTRY', suggested: true },
    { type: 'StringsArrParam', field: 'school', label: 'School', needs_id: 'SCHOOL' },
    { type: 'StringsArrParam', field: 'company', label: 'Company', needs_id: 'COMPANY' },
    { type: 'StringsArrParam', field: 'past_company', label: 'Past company', needs_id: 'COMPANY' },
    { type: 'StringsArrParam', field: 'connection_of', label: 'Connection of', needs_id: 'PEOPLE' },
    { type: 'StringsArrParam', field: 'followers_of', label: 'Followers of', needs_id: 'PEOPLE' },
    { type: 'StringsArrParam', field: 'service', label: 'Service', needs_id: 'SERVICE' },
    
];

export default CPeopleSearchParamsList