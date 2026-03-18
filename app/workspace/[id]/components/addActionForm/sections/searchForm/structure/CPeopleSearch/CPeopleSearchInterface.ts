
type paramObj = {  id: string, label: string};

export interface BodyParamsCPostSearch{
    name: string;
    keywords?: string;
    industry?: paramObj[];       // retrieve search parameter type INDUSTRY
    location?: paramObj[];       // retrieve search parameter type LOCATION
    profile_language?: string[]; // ISO 639-1 language code
    network_distance?: 1 | 2 | 3;
    company?: paramObj[]; // retrieve search parameter type COMPANY 
    past_company?: paramObj[]; // retrieve search parameter type COMPANY 
    school?: paramObj[]; // retrieve search parameter type SCHOOL
    service?: paramObj[]; // retrieve search parameter type SERVICE
    connection_of?: paramObj[]; // retrieve search parameter type CONNECTIONS
    followers_of?: paramObj[]; // retrieve search parameter type PEOPLE
    open_to?: ["proBono" | "boardMember"];
    advanced_keywores?: {first_name?: string; last_name?: string; title?: string; company?: string; school?: string};
}