export interface GetParams {
    type: "UniqueParam" | "InExParam" | "StringsArrParam" | "BoolParam" | "StringParam" | "MinMaxArr"
    field: string,
    label: string,
    needs_id?: "LOCATION" | "INDUSTRY" | "SCHOOL" | "COMPANY" | "DEPARTMENT" | "JOB_TITLE" | "ACCOUNT_LISTS" | "LEAD_LISTS" | "PERSONA" | "PEOPLE" | "GROUPS" | "SERVICE"
    suggested?: boolean
}

let CCompanySearchParamsList: GetParams[] = [
    { type: 'StringsArrParam', field: 'location', label: 'Location', needs_id: 'LOCATION', suggested: true },
    { type: 'StringsArrParam', field: 'industry', label: 'Industry', needs_id: 'INDUSTRY', suggested: true },
    { type: 'UniqueParam', field: 'company_headcount', label: 'Company headcount' },
    { type: 'BoolParam', field: 'has_job_offers', label: 'Has job offers' },
];

export default CCompanySearchParamsList
