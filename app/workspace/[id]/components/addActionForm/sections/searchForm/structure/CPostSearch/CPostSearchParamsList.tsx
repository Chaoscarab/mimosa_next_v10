export interface GetParams {
    type: "UniqueParam" | "InExParam" | "StringsArrParam" | "BoolParam" | "StringParam" | "MinMaxArr"
    field: string,
    label: string,
    needs_id?: "LOCATION" | "INDUSTRY" | "SCHOOL" | "COMPANY" | "DEPARTMENT" | "JOB_TITLE" | "ACCOUNT_LISTS" | "LEAD_LISTS" | "PERSONA" | "PEOPLE" | "GROUPS" | "SERVICE"
    suggested?: boolean
}

let CPostSearchParamsList: GetParams[] = [
    { type: 'UniqueParam', field: 'sort_by', label: 'Sort by' },
    { type: 'UniqueParam', field: 'date_posted', label: 'Date posted', suggested: true },
    { type: 'UniqueParam', field: 'content_type', label: 'Content type' },
    { type: 'UniqueParam', field: 'posted_by', label: 'Posted by' },
    { type: 'UniqueParam', field: 'mentioning', label: 'Mentioning' },
    { type: 'UniqueParam', field: 'author', label: 'Author' },
];

export default CPostSearchParamsList
