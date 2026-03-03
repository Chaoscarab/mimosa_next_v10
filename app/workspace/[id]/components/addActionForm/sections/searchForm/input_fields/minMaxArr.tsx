//    { type: 'StringsArrParam', field: 'groups', labels: { label: 'Groups', needs_id: 'GROUPS' } },
/**
 *   groups: z.array(z.string()).optional(),
 */

/**
 * location: [string, string, string...]
 */

import { Plus,X } from "lucide-react"
import React, { useState } from "react"
import { Button } from "./ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"

type MyCustomInputProps = {
    label: string
    value: {min?: 0|1|3|6|10; max?: 1|2|5|10}[]
    onChange: (value: {min?: 0|1|3|6|10; max?: 1|2|5|10}[]) => void
}

const MinMaxArr: React.FC<MyCustomInputProps> = ({ label, value, onChange }) => {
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
    // Check if object with same values already exists
    const isDuplicate = ObjArr.some(obj => 
        obj.min === outObj.min && obj.max === outObj.max
    );
    if(isDuplicate){
        return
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
            <div className="flex items-center justify-between m-2 px-3 py-1 bg-gray-600 hover:bg-gray-500 rounded-md transition-colors w-fit">
                <div className="flex-1 ml-2 text-gray-200">{props.object.min !== undefined? `${props.object.min}`: "" }{ props.object.min !== undefined && props.object.max !== undefined? " to " : ""}{props.object.max !== undefined? `${props.object.max}`: "" }</div>
                <X size="1em" className="text-red-400 cursor-pointer ml-2 mr-2 hover:text-red-300" onClick={() => removeObj(props.index)} />
            </div>  
        )
    }

  return(
        <div className="space-y-3">
            
                <label className="text-sm font-semibold text-gray-300 block mb-2">{label}</label>
                {
                    inputError? 
                    <div className="flex items-center p-2 bg-red-900/20 border border-red-500/50 rounded-md mb-2 mt-2">
                        <div className="m-auto text-sm text-red-400">Minimum cannot be more than the maximum</div>
                        <X size="1em" className="text-red-400 cursor-pointer ml-2 hover:text-red-300" onClick={() => setInputError(false)} />
                    </div> : <></>
                }
                <div className="flex w-full mt-2 max-w-sm items-center space-x-2">
                    <div className="text-gray-300">From:</div>
                    <Select value={min} onValueChange={setMin}>
                        <SelectTrigger className="w-45 bg-gray-700 border-gray-600 text-gray-200">
                            <SelectValue placeholder="Minimum" className="text-gray-400" />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-700 border-gray-600">
                            <SelectItem value="-" className="text-gray-200 hover:bg-gray-600">Any</SelectItem>
                            <SelectItem value="0" className="text-gray-200 hover:bg-gray-600">0</SelectItem>
                            <SelectItem value="1" className="text-gray-200 hover:bg-gray-600">1</SelectItem>
                            <SelectItem value="3" className="text-gray-200 hover:bg-gray-600">3</SelectItem>
                            <SelectItem value="6" className="text-gray-200 hover:bg-gray-600">6</SelectItem>
                            <SelectItem value="10" className="text-gray-200 hover:bg-gray-600">10</SelectItem>
                        </SelectContent>
                    </Select>
                    <div className="text-gray-300">To:</div>
                    <Select value={max} onValueChange={setMax}>
                        <SelectTrigger className="w-45 bg-gray-700 border-gray-600 text-gray-200">
                            <SelectValue placeholder="Maximum" className="text-gray-400"/>
                        </SelectTrigger>
                        <SelectContent className="bg-gray-700 border-gray-600">
                            <SelectItem value="-" className="text-gray-200 hover:bg-gray-600">Any</SelectItem>
                            <SelectItem value="1" className="text-gray-200 hover:bg-gray-600">1</SelectItem>
                            <SelectItem value="2" className="text-gray-200 hover:bg-gray-600">2</SelectItem>
                            <SelectItem value="5" className="text-gray-200 hover:bg-gray-600">5</SelectItem>
                            <SelectItem value="10" className="text-gray-200 hover:bg-gray-600">10</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button variant="outline" type="button" onClick={(e) => addObj()} className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600">
                        <Plus />
                    </Button>

            </div>
            <div>  
                {value.length > 0 ? 
    <div className="mt-2">
        <div className="text-gray-300">Selected {label}:</div>
        <div className="flex flex-row flex-wrap">{value.map((element, index) => <FieldElement key={index} object={element} index={index}/>)}</div>
    </div> 
    : null
}
            </div>
        </div>
  )
}
export default MinMaxArr