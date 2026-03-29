//    { type: 'StringsArrParam', field: 'groups', labels: { label: 'Groups', needs_id: 'GROUPS' } },
/**
 *   groups: z.array(z.string()).optional(),
 */

/**
 * location: [string, string, string...]
 */

import { Plus,X } from "lucide-react"
import React, { useEffect, useState } from "react"
import { Button } from "./ui/button"
import { Input } from "./ui/input"



type MyCustomInputProps = {
    label: string
    value: string[]
    onChange: (value: string[]) => void
}

const StringArr: React.FC<MyCustomInputProps> = ({ label, value, onChange }) => {
    const [inputValue, setInputValue] = useState('');

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(event.target.value);
  };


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
            <div className="flex items-center justify-between m-2 px-3 py-1 bg-gray-600 hover:bg-gray-500 rounded-md transition-colors w-fit">
                <div className="flex-1 ml-2 text-gray-200">{props.label}</div>
                <X size="1em" className="text-red-400 cursor-pointer ml-2 mr-2 hover:text-red-300" onClick={() => removeString(props.index)} />
            </div>  
        )
    }
  return(
        <div className="space-y-3">
            <div>
                <label className="text-sm font-semibold text-gray-300 block mb-2">{label}</label>
                <div className="flex w-full items-center space-x-2">
                    <Input 
                      placeholder={`Add ${label}`} 
                      value={inputValue} 
                      type="text" 
                      onChange={handleChange}
                      className="bg-gray-700 border-gray-600 text-gray-200 placeholder:text-gray-500 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <Button 
                      variant="outline" 
                      type="button" 
                      onClick={(e) => addString(inputValue)}
                      className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600"
                    >
                        <Plus />
                    </Button>
                </div>
            </div>
            {value.length > 0 && (
                <div className="mt-2">
                    <div className="text-sm text-gray-400 mb-2">Selected {label}:</div>
                    <div className="flex flex-row flex-wrap">{value.map((element, index) => <FieldElement key={index} label={element} index={index}/>)}</div>
                </div>
            )}
        </div>
  )
}
export default StringArr