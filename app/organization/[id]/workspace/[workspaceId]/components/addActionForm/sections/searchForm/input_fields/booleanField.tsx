import React from "react"
import { Switch } from "./ui/switch"



type MyCustomInputProps = {
    label: string
    value: boolean | undefined
    onChange: (value: boolean) => void
}

const StringArr: React.FC<MyCustomInputProps> = ({ label, value, onChange }) => {

  const handleChange = () => {
    // If undefined, treat as false and toggle to true
    // If false, toggle to true
    // If true, toggle to false
    onChange(value !== true);
  };

  return(
        <div className="p-4 bg-gray-700 border border-gray-600 rounded-lg">
            <div className="flex items-center gap-4">
                <label className="text-sm font-semibold text-gray-300 flex-1">{label}?</label>
                <Switch checked={value === true} onCheckedChange={handleChange}/>
                <span className="text-sm text-gray-400">{value === true ? "Yes" : "No"}</span>
            </div>
        </div>
  )
}
export default StringArr