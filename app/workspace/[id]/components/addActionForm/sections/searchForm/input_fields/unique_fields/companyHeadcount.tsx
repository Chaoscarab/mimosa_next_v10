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
    value: { min?: 1|11|51|201|501|1001|5001|10001; max?: 10|50|200|500|1000|5000|10000 }[]
    onChange: (value: { min?: 1|11|51|201|501|1001|5001|10001; max?: 10|50|200|500|1000|5000|10000 }[]) => void
}

const CompanyHeadcount: React.FC<MyCustomInputProps> = ({ label, value, onChange }) => {
    const [min, setMin] = useState<string>('')
    const [max, setMax] = useState<string>('')
    const [inputError, setInputError] = useState(false)


    const removeObj = (index: number) => {
    const stringArr = [...value];
    stringArr.splice(index, 1);
    onChange(stringArr);
}



    const addObj = () => {
    
    let ObjArr = [...value];
    let outObj: {[key: string]: number} = {}
    if((min === '' || min === "-") && (max === '' || max === "-")){
        console.log('no input')
        return
    }
    console.log('login check:')
    console.log(!(min === '' || min === "-") && !(max === '' || max === "-"))
    if(!(min === '' || min === "-") && !(max === '' || max === "-")){
        if(parseInt(min) > parseInt(max)){
            setInputError(true);
            console.log("input error")
            return;
        }
    }
    console.log(`min: ${min}, max: ${max}`)
    console.log(parseInt(min))
    if(min !== "" && min != "-"){
        outObj["min"] = parseInt(min)
    }
    if(max !== "" && max != "-"){
        outObj["max"] = parseInt(max)
    }
    
    ObjArr.push(outObj);
    onChange(ObjArr);
    setInputError(false)
    setMin('');
    setMax('');
}

    // Ensure updateState is called with meaningful logic when needed
    const FieldElement = (props:{object: {min?: number, max?: number}, index:number}) => {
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
                <div style={{ flex: 1, marginLeft: ".5em"}}>{props.object.min !== undefined? `${props.object.min}`: "" }{ props.object.min !== undefined && props.object.max !== undefined? " to " : ""}{props.object.max !== undefined? `${props.object.max}`: "" }</div>
                <X  size="1em" color="red" style={{ cursor: "pointer", marginLeft: ".25em", marginRight: ".5em" }} onClick={() => removeObj (props.index)} />
            </div>  
        )
    }

  return(
        <div>
            <div className="w-[400px]">
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <h1 style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal", fontWeight: "bold" }} className="text-gray-200">{label}</h1>
                </div>
                {
                    inputError? 
                    <div className="bg-red-900 border border-red-700 rounded-md text-center flex mt-2">
                        <div className="m-auto text-red-200">Minimum cannot be more than the maximum</div>
                        <X size="1em" color="red" style={{ cursor: "pointer", marginTop:".25em", marginLeft: ".25em", marginRight: ".5em" }} onClick={() => setInputError(false)} />
                    </div> : <></>
                }
                <div className="flex w-full mt-2 max-w-sm items-center space-x-2">
                    <div className="text-gray-300">From:</div>
                    <Select value={min} onValueChange={setMin}>
                        <SelectTrigger className="w-[180px] bg-gray-700 border-gray-600 text-gray-200">
                            <SelectValue placeholder="Minimum" className="text-gray-400" />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-700 border-gray-600">
                            <SelectItem value="-" className="text-gray-200 hover:bg-gray-600">Any</SelectItem>
                            <SelectItem value="1" className="text-gray-200 hover:bg-gray-600">1</SelectItem>
                            <SelectItem value="11" className="text-gray-200 hover:bg-gray-600">11</SelectItem>
                            <SelectItem value="51" className="text-gray-200 hover:bg-gray-600">51</SelectItem>
                            <SelectItem value="201" className="text-gray-200 hover:bg-gray-600">201</SelectItem>
                            <SelectItem value="501" className="text-gray-200 hover:bg-gray-600">501</SelectItem>
                            <SelectItem value="1001" className="text-gray-200 hover:bg-gray-600">1001</SelectItem>
                            <SelectItem value="5001" className="text-gray-200 hover:bg-gray-600">5001</SelectItem>
                            <SelectItem value="10001" className="text-gray-200 hover:bg-gray-600">10001</SelectItem>
                        </SelectContent>
                    </Select>
                    <div className="text-gray-300">To:</div>
                    <Select value={max} onValueChange={setMax}>
                        <SelectTrigger className="w-[180px] bg-gray-700 border-gray-600 text-gray-200">
                            <SelectValue placeholder="Maximum" className="text-gray-400"/>
                        </SelectTrigger>
                        <SelectContent className="bg-gray-700 border-gray-600">
                            <SelectItem value="-" className="text-gray-200 hover:bg-gray-600">Any</SelectItem>
                            <SelectItem value="10" className="text-gray-200 hover:bg-gray-600">10</SelectItem>
                            <SelectItem value="50" className="text-gray-200 hover:bg-gray-600">50</SelectItem>
                            <SelectItem value="200" className="text-gray-200 hover:bg-gray-600">200</SelectItem>
                            <SelectItem value="500" className="text-gray-200 hover:bg-gray-600">500</SelectItem>
                            <SelectItem value="1000" className="text-gray-200 hover:bg-gray-600">1000</SelectItem>
                            <SelectItem value="5000" className="text-gray-200 hover:bg-gray-600">5000</SelectItem>
                            <SelectItem value="10000" className="text-gray-200 hover:bg-gray-600">10000</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button variant="outline" type="button" onClick={(e) => addObj()}>
                        <Plus />
                    </Button>
                </div>
            </div>
            <div>  
                {value.length > 0 ? 
    <div className="mt-2">
        <div style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal"}} className="text-gray-300">Selected {label}:</div>
        <div className="flex flex-row flex-wrap">{value.map((element, index) => <FieldElement key={index} object={element} index={index}/>)}</div>
    </div> 
    : null
}
            </div>
        </div>
  )
}
export default CompanyHeadcount