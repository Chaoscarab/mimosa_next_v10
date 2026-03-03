import { Plus,X } from "lucide-react"
import React, { useEffect, useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs"
import { Button } from "../ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select"



type MyCustomInputProps = {
    label: string
    value: {include: string[], exclude: string[]}
    onChange: (value: {include: string[], exclude: string[]}) => void
}

const Seniority: React.FC<MyCustomInputProps> = ({ label, value, onChange }) => {
    const [includeExclude, setIncludeExclude] = useState<{include: string[], exclude: string[]}>({include:[], exclude: []})
    const [inputValue, setInputValue] = useState('');

const SeniorityType: {code: string, label: string}[] = [
    { code: "owner_partner", label: "Owner / Partner" },
    { code: "cxo", label: "CXO" },
    { code: "vice_president", label: "Vice President" },
    { code: "director", label: "Director" },
    { code: "experienced_manager", label: "Experienced Manager" },
    { code: "entry_level_manager", label: "Entry Level Manager" },
    { code: "strategic", label: "Strategic" },
    { code: "senior", label: "Senior" },
    { code: "entry_level", label: "Entry Level" },
    { code: "in_training", label: "In Training" }
]

const getLabelByCode = (code: string): string => {
  const found = SeniorityType.find(item => item.code === code);
  return found ? found.label : code;
}

    useEffect(() => {
        setIncludeExclude(value)
    }, [value])

    const updateState = (array: 'include' | 'exclude', inputString?: string, indexToRemove?: number ) => {
        let includeArr = [...includeExclude.include];
        let excludeArr = [...includeExclude.exclude];
        if (inputString && indexToRemove === undefined) {
            if((includeArr.indexOf(inputString) < 0 && array === 'include') || (excludeArr.indexOf(inputString) < 0 && array === 'exclude')){

                if (array === 'include' && includeArr.indexOf(inputString) < 0) { 
                    if(excludeArr.indexOf(inputString) >= 0){
                        excludeArr.splice(excludeArr.indexOf(inputString), 1);
                    }
                    includeArr.push(inputString);
                }else if(array === 'exclude' && excludeArr.indexOf(inputString) < 0){
                    if(includeArr.indexOf(inputString) >= 0){
                        includeArr.splice(includeArr.indexOf(inputString), 1);
                    }
                    excludeArr.push(inputString);
                    
                }
            }
        }
        if (indexToRemove !== undefined) {
            if (array === 'include') {
                includeArr.splice(indexToRemove, 1);
            } else {
                excludeArr.splice(indexToRemove, 1);
            }
        }

        const updatedState = { include: includeArr, exclude: excludeArr };
        setIncludeExclude(updatedState);
        onChange(updatedState);
    }


    const FieldElement = (props:{label: string, index:number, parent: 'include' | 'exclude'}) => {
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
                <div style={{ flex: 1, marginLeft: ".5em"}}>{getLabelByCode(props.label)}</div>
                <X  size="1em" color="red" style={{ cursor: "pointer", marginLeft: ".25em", marginRight: ".5em" }} onClick={() => updateState(props.parent, undefined, props.index)} />
            </div>
                
                
        )
    }

    const SelectElement = (props:{include: boolean}) => {

    return (<Select value={inputValue} onValueChange={setInputValue}>
                        <SelectTrigger className="w-[180px] bg-gray-700 border-gray-600 text-gray-200">
                            <SelectValue placeholder="Seniority" className="text-gray-400" />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-700 border-gray-600">
                            <SelectItem value="-" className="text-gray-200 hover:bg-gray-600">Any</SelectItem>
                            {SeniorityType.map((item, index) => {
                                let include = props.include
                            if(props.include){
                                if(includeExclude.include.includes(item.code)){
                                    return
                                } 
                            }else{
                                if(includeExclude.exclude.includes(item.code)){
                                    return
                                } 
                            }
                               return <SelectItem key={index} value={item.code} className="text-gray-200 hover:bg-gray-600">{item.label}</SelectItem> 
                            })}
                        </SelectContent>
                    </Select>)
                    }
  return(
        <div>
            <Tabs defaultValue="include" className="w-[400px]">
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <h1 style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal", fontWeight: "bold" }} className="text-gray-200">{label}</h1>
                    <TabsList className="bg-gray-700 border border-gray-600 gap-1">
                        <TabsTrigger value="include" className="data-[state=active]:bg-gray-600 data-[state=active]:text-gray-100 text-gray-400">
                            Include
                            </TabsTrigger>

                        <TabsTrigger value="exclude" className="data-[state=active]:bg-gray-600 data-[state=active]:text-gray-100 text-gray-400">
                            Exclude
                            </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="include" className="flex w-full max-w-sm items-center space-x-2">
                    <SelectElement include={true}/>
                    <Button  type="button" variant="outline" onClick={ () => updateState('include', inputValue)}>
                        <Plus />
                    </Button>
                </TabsContent>

                <TabsContent value="exclude" className="flex w-full max-w-sm items-center space-x-2">
                    <SelectElement include={false}/>
                    <Button variant="outline" onClick={ () => updateState('exclude', inputValue)}>
                        <Plus />
                    </Button>
                </TabsContent>
            </Tabs>

            <div>  
                {includeExclude.include.length > 0 ? 
                    <div className="mt-2">
                        <div style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal"}} className="text-gray-300">Including:</div>
                        <div className="flex flex-row flex-wrap">{includeExclude.include.map((element, index) => <FieldElement key={index} label={element} index={index} parent="include"/>)}</div>
                    </div> 
                    : null
                }
            </div>
            <div>  
                {includeExclude.exclude.length > 0 ? 
                    <div className="mt-2">
                        <div style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal"}} className="text-gray-300">Excluding:</div>
                        <div className="flex flex-row flex-wrap"> {includeExclude.exclude.map((element, index) =><FieldElement key={index} label={element} index={index} parent="exclude"/>)}</div>
                    </div> 
                    : null
                }
            </div>
        </div>
  )
}
export default Seniority