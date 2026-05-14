import React, { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import IdResultSelector from "../elements/idResultSelector";

type ParamObj = { id: string; label: string };

type IdArrayParamProps = {
  label: string;
  value: ParamObj[];
  onChange: (value: ParamObj[]) => void;
  needs_id?: string;
  field: string;
  mediaAccountId?: string;
  workspaceId?: string;
  userId?: string;
};

const IdArrayParam: React.FC<IdArrayParamProps> = ({
  label,
  value,
  onChange,
  needs_id,
  mediaAccountId,
  workspaceId,
  userId
}) => {
  const [inputValue, setInputValue] = useState('');
  const [selectingIds, setSelectingIds] = useState(false);
  const [lookupKeyword, setLookupKeyword] = useState('');

  const addManual = (inputString: string) => {
    if (!inputString) return;
    if (value.some(item => item.label === inputString)) return;
    onChange([...value, { id: inputString, label: inputString }]);
    setInputValue('');
  };

  const removeItem = (index: number) => {
    const next = [...value];
    next.splice(index, 1);
    onChange(next);
  };

  const updateFromSearch = (selectedIds: ParamObj[]) => {
    const existing = new Set(value.map(item => item.id));
    const merged = [...value, ...selectedIds.filter(item => !existing.has(item.id))];
    onChange(merged);
    setSelectingIds(false);
    setLookupKeyword('');
  };

  return (
    <div>
      <div className="w-100">
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <h1 className="text-gray-200 font-bold">{label}</h1>
        </div>

        <div className="flex w-full max-w-sm items-center space-x-2 mt-2">
          <Input 
            placeholder={`${label}`} 
            value={inputValue} 
            type="text" 
            onChange={(e) => setInputValue(e.target.value)}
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
                setSelectingIds(true);
              } else {
                addManual(inputValue);
              }
            }}
            className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600"
          >
            <Plus />
          </Button>
        </div>

        {needs_id && selectingIds && mediaAccountId && workspaceId && userId && (
          <IdResultSelector
            keyword={lookupKeyword}
            type="include"
            updateState={(items, _type) => updateFromSearch(items)}
            parameterType={needs_id}
            mediaAccountId={mediaAccountId}
            workspaceId={workspaceId}
            userId={userId}
          />
        )}
      </div>

      {value.length > 0 && (
        <div className="mt-2">
          <div className="text-gray-300">Selected {label}:</div>
          <div className="flex flex-row flex-wrap">
            {value.map((element, index) => (
              <div
                key={`${element.id}-${index}`}
                className="flex items-center justify-between m-2 px-3 py-1 bg-gray-700 hover:bg-gray-600 active:bg-gray-500 rounded-md transition-colors w-fit border border-gray-600 text-gray-200"
              >
                <div className="flex-1 ml-2">{element.label}</div>
                <X size="1em" className="text-red-400 cursor-pointer ml-2 mr-2 hover:text-red-300" onClick={() => removeItem(index)} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default IdArrayParam;
