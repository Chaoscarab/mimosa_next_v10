//    { type: 'StringsArrParam', field: 'groups', labels: { label: 'Groups', needs_id: 'GROUPS' } },
/**
 *   groups: z.array(z.string()).optional(),
 */

/**
 * location: [string, string, string...]
 */

import { Plus,X } from "lucide-react"
import React, { useState } from "react"
import { Button } from "../ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select"


type MyCustomInputProps = {
    label: string
    value: string[]
    onChange: (value: string[]) => void
}

const CompanyType: React.FC<MyCustomInputProps> = ({ label, value, onChange }) => {
    const [inputValue, setInputValue] = useState('')

    const companyTypeArr: { code: string, label: string }[] = [
        { code: "public_company", label: "Public Company" },
        { code: "privately_held", label: "Privately Held" },
        { code: "non_profit", label: "Non-Profit" },
        { code: "educational_institution", label: "Educational Institution" },
        { code: "partnership", label: "Partnership" },
        { code: "self_employed", label: "Self Employed" },
        { code: "self_owned", label: "Self Owned" },
        { code: "government_agency", label: "Government Agency" }
    ]



    const removeString = (index: number) => {
    const stringArr = [...value];
    stringArr.splice(index, 1);
    onChange(stringArr);
}


    const addString = (inputString: string) => {
    if (!inputValue || value.indexOf(inputString) > -1) return;
    let stringArr = [...value];
    stringArr.push(inputString);
    onChange(stringArr);
    setInputValue(""); // Optionally clear input after add
}

    // Ensure updateState is called with meaningful logic when needed
    const FieldElement = (props:{label: string, index:number}) => {
        return(
            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    margin: "1em",
                    width: "fit-content",
                    transition: "background 0.2s",
                    textAlign: "center"

                }}
                className="bg-gray-700 hover:bg-gray-600 active:bg-gray-500 rounded-md border border-gray-600 text-gray-200"
            >
                <div style={{ flex: 1, marginLeft: ".5em"}}>{props.label}</div>
                <X  size="1em" color="red" style={{ cursor: "pointer", marginLeft: ".25em", marginRight: ".5em" }} onClick={() => removeString (props.index)} />
            </div>  
        )
    }
  return(
        <div>
            <div className="w-[400px]">
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <h1 style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal", fontWeight: "bold" }} className="text-gray-200">{label}</h1>
                </div>

                <div className="flex w-full max-w-sm items-center space-x-2">
                    <Select value={inputValue} onValueChange={setInputValue}>
                                            <SelectTrigger className="w-[180px] bg-gray-700 border-gray-600 text-gray-200">
                                                <SelectValue placeholder="Company Type" className="text-gray-400" />
                                            </SelectTrigger>
                                            <SelectContent className="bg-gray-700 border-gray-600">
                                                <SelectItem value="-" className="text-gray-200 hover:bg-gray-600">Any</SelectItem>
                                                {companyTypeArr.map((item, index) => {
                                                    if(value.includes(item.code)){
                                                        return
                                                    } 
                                                   return <SelectItem key={index} value={item.code} className="text-gray-200 hover:bg-gray-600">{item.label}</SelectItem> 
                                                })}
                                            </SelectContent>
                                        </Select>
                    <Button type="button" variant="outline" onClick={(e) => addString(inputValue)}>
                        <Plus />
                    </Button>
                </div>
            </div>
            <div>  
                {value.length > 0 ? 
                    <div className="mt-2">
                        <div style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal"}} className="text-gray-300">Selected {label}:</div>
                        <div className="flex flex-row flex-wrap">{value.map((element, index) => <FieldElement key={index} label={element} index={index}/>)}</div>
                    </div> 
                    : null
                }
            </div>
        </div>
  )
}
export default CompanyType