//    { type: 'StringsArrParam', field: 'groups', labels: { label: 'Groups', needs_id: 'GROUPS' } },
/**
 *   groups: z.array(z.string()).optional(),
 */

/**
 * location: [string, string, string...]
 */

import { Plus,X } from "lucide-react"
import React, { useEffect, useState } from "react"
import { Button } from "../ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select"

type MyCustomInputProps = {
    label: string
    value: string[]
    onChange: (value: string[]) => void
}

const ProfileLanguage: React.FC<MyCustomInputProps> = ({ label, value, onChange }) => {


    let abscentArr: {code: string, label: string}[] = [
        {code: "en", label: "English"},
        {code: "es", label: "Spanish"},
        {code: "ja", label: "Japanese"},
        {code: "hi", label: "Hindi"},
        {code: "zh", label: "Chinese"}
    ]

    let includeArr: {code: string, label: string}[] = [
    ]

    value.forEach((item) => {
        switch(item){
            case "en":
                {
                    const idx = abscentArr.findIndex(l => l.code === "en" && l.label === "English");
                    if (idx !== -1) {
                        includeArr.push(abscentArr.splice(idx, 1)[0]);
                    }
                }
                break;
            case "es":
                {
                    const idx = abscentArr.findIndex(l => l.code === "es" && l.label === "Spanish");
                    if (idx !== -1) {
                        includeArr.push(abscentArr.splice(idx, 1)[0]);
                    }
                }
                break;
            case "ja":
                {
                    const idx = abscentArr.findIndex(l => l.code === "ja" && l.label === "Japanese");
                    if (idx !== -1) {
                        includeArr.push(abscentArr.splice(idx, 1)[0]);
                    }
                }
                break;
            case "hi":
                {
                    const idx = abscentArr.findIndex(l => l.code === "hi" && l.label === "Hindi");
                    if (idx !== -1) {
                        includeArr.push(abscentArr.splice(idx, 1)[0]);
                    }
                }
                break;
            case "zh":
                {
                    const idx = abscentArr.findIndex(l => l.code === "zh" && l.label === "Chinese");
                    if (idx !== -1) {
                        includeArr.push(abscentArr.splice(idx, 1)[0]);
                    }
                }
                break;
            default:
                break;
        }})
    

    

    const [language, setLanguage] = useState<string>('')


    const removeLanguage = (index: number) => {
    const stringArr = [...value];
    stringArr.splice(index, 1);
    onChange(stringArr);
}




    const addLanguage = () => {
    
    let langArr = [...value];
    if(language === '' || language === "-"){
        console.log('no input')
        return
    }
    if(value.indexOf(language) > -1){
        return
    }
    langArr.push(language);
    onChange(langArr);
    setLanguage('');
}

    // Ensure updateState is called with meaningful logic when needed
    const FieldElement = (props:{label:string, index: number}) => {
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
                <X  size="1em" color="red" style={{ cursor: "pointer", marginLeft: ".25em", marginRight: ".5em" }} onClick={() => removeLanguage(props.index)} />
            </div>  
        )
    }

  return(
        <div>
            <div className="w-[400px]">
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <h1 style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal", fontWeight: "bold" }} className="text-gray-200">{label}</h1>
                </div>
                <div className="flex w-full mt-2 max-w-sm items-center space-x-2">
                    <div className="text-gray-300">Selected:</div>
                    <Select value={language} onValueChange={setLanguage}>
                        <SelectTrigger className="w-[180px] bg-gray-700 border-gray-600 text-gray-200">
                            <SelectValue placeholder="Language" className="text-gray-400" />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-700 border-gray-600">
                            <SelectItem value="-" className="text-gray-200 hover:bg-gray-600">Any</SelectItem>
                            {abscentArr.map((item, index) => {
                               return <SelectItem key={index} value={item.code} className="text-gray-200 hover:bg-gray-600">{item.label}</SelectItem> 
                            })}
                        </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" onClick={(e) => addLanguage()}>
                        <Plus />
                    </Button>
                </div>
            </div>
            <div>  
                {includeArr.length > 0 ? 
    <div className="mt-2">
        <div style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal"}} className="text-gray-300">Selected {label}s:</div>
        <div className="flex flex-row flex-wrap">{includeArr.map((element, index) => <FieldElement key={index} index={index} label={element.label}/>)}</div>
    </div> 
    : null
}
            </div>
        </div>
  )
}
export default ProfileLanguage