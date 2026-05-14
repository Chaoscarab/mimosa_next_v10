//    { type: 'InExParam', field: 'school', label: 'School', needs_id: 'SCHOOL' },
/**
 *   location: z.object({
     include: z.array(z.string()).optional(),
     exclude: z.array(z.string()).optional(),
   }).optional(),
 */

/**
 *  {
 * location: {
 * include: [string, string, string...]
 * exclude: [string, string, string]
 * }
 * }
 * 
 */

import { Plus,X } from "lucide-react"
import React, { useEffect, useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import IdResultSelector from "../elements/idResultSelector"

type idObject = {
    id: string,
    label: string
}

type MyCustomInputProps = {
    label: string
    value: {include: idObject[], exclude: idObject[]}
    needs_id?: string
    onChange: (value: {include: idObject[], exclude: idObject[]}) => void
    field: string
    mediaAccountId?: string
    workspaceId?: string
    userId?: string
}

const IncludeExcludeString: React.FC<MyCustomInputProps> = ({ label, value, onChange, needs_id, field, mediaAccountId, workspaceId, userId }) => {
    const [includeExclude, setIncludeExclude] = useState<{include: idObject[], exclude: idObject[]}>({include:[], exclude: []})
    const [inputValue, setInputValue] = useState('');
    const [selectingIds, setSelectingIds] = useState(false);
    const [lookupKeyword, setLookupKeyword] = useState('');
    const [lookupType, setLookupType] = useState<'include' | 'exclude'>('include');
   // console.log(needs_id)

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(event.target.value);
  };



    useEffect(() => {
        setIncludeExclude(value)
    }, [value])




    const updateState = (array: 'include' | 'exclude', inputString?: string, id?: string, indexToRemove?: number ) => {
        //make api call let response = await Handshake.
        let includeArr = [...includeExclude.include];
        let excludeArr = [...includeExclude.exclude];
        let arrObj = {label: '', id: ''}
        if(inputString){
            arrObj.label = inputString
        }
        if(id){
            arrObj.id = id
        }
        
        if (inputString && indexToRemove === undefined) {
            if((includeArr.indexOf(arrObj) < 0 && array === 'include') || (excludeArr.indexOf(arrObj) < 0 && array === 'exclude')){

                if (array === 'include' && includeArr.indexOf(arrObj) < 0) { 
                    if(excludeArr.indexOf(arrObj) >= 0){
                        excludeArr.splice(excludeArr.indexOf(arrObj), 1);
                    }
                    includeArr.push(arrObj);
                }else if(array === 'exclude' && excludeArr.indexOf(arrObj) < 0){
                    if(includeArr.indexOf(arrObj) >= 0){
                        includeArr.splice(includeArr.indexOf(arrObj), 1);
                    }
                    excludeArr.push(arrObj);
                    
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

    const updateIDs = (selectedIds: idObject[], type: "include" | "exclude" ) => {
        //make api call let response = await Handshake.
        let includeArr = [...includeExclude.include];  
        let excludeArr = [...includeExclude.exclude];

        function removeObjectsFromArray(arrayToRemove: { id: string, label: string }[], targetArray: { id: string, label: string }[]): { id: string, label: string }[] {
                    const idsToRemove = new Set(arrayToRemove.map(obj => obj.id));
                    return targetArray.filter(obj => !idsToRemove.has(obj.id));
                }

        if(type === "include"){
            excludeArr = removeObjectsFromArray(selectedIds, excludeArr)
            includeArr = [...includeArr, ...selectedIds]
        }else{
            includeArr = removeObjectsFromArray(selectedIds, includeArr)
            excludeArr = [...excludeArr, ...selectedIds]
        }



        const updatedState = { include: includeArr, exclude: excludeArr };
        setIncludeExclude(updatedState);
        onChange(updatedState);
        setSelectingIds(false)
        setLookupKeyword('')
    }



    // Ensure updateState is called with meaningful logic when needed
    const FieldElement = (props:{label: string, index:number, parent: 'include' | 'exclude'}) => {
        return(
            <div className="flex items-center justify-between m-2 px-3 py-1 bg-gray-600 hover:bg-gray-500 rounded-md transition-colors w-fit">
                <div className="flex-1 ml-2 text-gray-200">{props.label}</div>
                <X size="1em" className="text-red-400 cursor-pointer ml-2 mr-2 hover:text-red-300" onClick={() => updateState(props.parent, undefined, undefined, props.index)} />
            </div>
        )
    }
  return(
        <div className="space-y-3">
            <Tabs defaultValue="include" className="w-full">
                <div className="flex items-center gap-4 mb-3">
                    <label className="text-sm font-semibold text-gray-300">{label}</label>
                    <TabsList className="bg-gray-700 border-gray-600 gap-1">
                        <TabsTrigger value="include" className="data-[state=active]:bg-gray-600 data-[state=active]:text-gray-200 text-gray-400">
                            Include
                        </TabsTrigger>
                        <TabsTrigger value="exclude" className="data-[state=active]:bg-gray-600 data-[state=active]:text-gray-200 text-gray-400">
                            Exclude
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="include" className="flex w-full items-center space-x-2">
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
        onClick={() => {
            if (needs_id) {
                const keyword = inputValue.trim();
                if (!keyword) return;
                setLookupKeyword(keyword);
                setLookupType('include');
                setSelectingIds(true);
            } else {
                updateState('include', inputValue);
            }
        }}
        className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600"
    >
        <Plus />
    </Button>
    {needs_id && selectingIds && mediaAccountId && workspaceId && userId && (
        <IdResultSelector 
            keyword={lookupKeyword} 
            type={lookupType} 
            updateState={updateIDs} 
            parameterType={needs_id}
            mediaAccountId={mediaAccountId}
            workspaceId={workspaceId}
            userId={userId}
        />
    )}
</TabsContent>

<TabsContent value="exclude" className="flex w-full items-center space-x-2">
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
        onClick={() => {
            if (needs_id) {
                const keyword = inputValue.trim();
                if (!keyword) return;
                setLookupKeyword(keyword);
                setLookupType('exclude');
                setSelectingIds(true);
            } else {
                updateState('exclude', inputValue);
            }
        }}
        className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600"
    >
        <Plus />
    </Button>
    {needs_id && selectingIds && mediaAccountId && workspaceId && userId && (
        <IdResultSelector 
            keyword={lookupKeyword} 
            type={lookupType} 
            updateState={updateIDs} 
            parameterType={needs_id}
            mediaAccountId={mediaAccountId}
            workspaceId={workspaceId}
            userId={userId}
        />
    )}
</TabsContent>
            </Tabs>
            

            {includeExclude.include.length > 0 && (
                <div className="mt-2">
                    <div className="text-sm text-gray-400 mb-2">Including:</div>
                    <div className="flex flex-row flex-wrap">{includeExclude.include.map((element, index) => <FieldElement key={index} label={element.label} index={index} parent="include"/>)}</div>
                </div>
            )}
            {includeExclude.exclude.length > 0 && (
                <div className="mt-2">
                    <div className="text-sm text-gray-400 mb-2">Excluding:</div>
                    <div className="flex flex-row flex-wrap"> {includeExclude.exclude.map((element, index) =><FieldElement key={index} label={element.label} index={index} parent="exclude"/>)}</div>
                </div>
            )}
        </div>
  )
}
export default IncludeExcludeString