import React, { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

type MyCustomInputProps = {
  label: string;
  value: { include: string[]; exclude: string[] };
  onChange: (value: { include: string[]; exclude: string[] }) => void;
};

const IncludeExcludeStringSimple: React.FC<MyCustomInputProps> = ({ label, value, onChange }) => {
  const [includeExclude, setIncludeExclude] = useState<{ include: string[]; exclude: string[] }>({ include: [], exclude: [] });
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    setIncludeExclude(value || { include: [], exclude: [] });
  }, [value]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(event.target.value);
  };

  const updateState = (array: 'include' | 'exclude', inputString?: string, indexToRemove?: number) => {
    let includeArr = [...includeExclude.include];
    let excludeArr = [...includeExclude.exclude];

    if (inputString && indexToRemove === undefined) {
      if (array === 'include') {
        if (!includeArr.includes(inputString)) includeArr.push(inputString);
        excludeArr = excludeArr.filter(item => item !== inputString);
      } else {
        if (!excludeArr.includes(inputString)) excludeArr.push(inputString);
        includeArr = includeArr.filter(item => item !== inputString);
      }
    }

    if (indexToRemove !== undefined) {
      if (array === 'include') includeArr.splice(indexToRemove, 1);
      else excludeArr.splice(indexToRemove, 1);
    }

    const updatedState = { include: includeArr, exclude: excludeArr };
    setIncludeExclude(updatedState);
    onChange(updatedState);
  };

  const FieldElement = (props: { label: string; index: number; parent: 'include' | 'exclude' }) => (
    <div className="flex items-center justify-between m-2 px-3 py-1 bg-gray-600 hover:bg-gray-500 rounded-md transition-colors w-fit">
      <div className="flex-1 ml-2 text-gray-200">{props.label}</div>
      <X
        size="1em"
        className="text-red-400 cursor-pointer ml-2 mr-2 hover:text-red-300"
        onClick={() => updateState(props.parent, undefined, props.index)}
      />
    </div>
  );

  return (
    <div className="space-y-3">
      <Tabs defaultValue="include" className="w-full">
        <div className="flex items-center gap-4 mb-3">
          <label className="text-sm font-semibold text-gray-300">{label}</label>
          <TabsList className="bg-gray-700 border-gray-600 gap-1">
            <TabsTrigger value="include" className="data-[state=active]:bg-gray-600 data-[state=active]:text-gray-200 text-gray-400">Include</TabsTrigger>
            <TabsTrigger value="exclude" className="data-[state=active]:bg-gray-600 data-[state=active]:text-gray-200 text-gray-400">Exclude</TabsTrigger>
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
            onClick={() => updateState('include', inputValue)}
            className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600"
          >
            <Plus />
          </Button>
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
            onClick={() => updateState('exclude', inputValue)}
            className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600"
          >
            <Plus />
          </Button>
        </TabsContent>
      </Tabs>

      {includeExclude.include.length > 0 && (
        <div className="mt-2">
          <div className="text-sm text-gray-400 mb-2">Including:</div>
          <div className="flex flex-row flex-wrap">
            {includeExclude.include.map((element, index) => (
              <FieldElement key={index} label={element} index={index} parent="include" />
            ))}
          </div>
        </div>
      )}

      {includeExclude.exclude.length > 0 && (
        <div className="mt-2">
          <div className="text-sm text-gray-400 mb-2">Excluding:</div>
          <div className="flex flex-row flex-wrap">
            {includeExclude.exclude.map((element, index) => (
              <FieldElement key={index} label={element} index={index} parent="exclude" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default IncludeExcludeStringSimple;
