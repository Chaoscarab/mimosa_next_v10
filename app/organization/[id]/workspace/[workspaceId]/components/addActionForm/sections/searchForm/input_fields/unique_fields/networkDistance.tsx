import React, { useState, useEffect } from "react"
import { Toggle } from "../ui/toggle"

type MyCustomInputProps = {
    label: string
    value: (1 | 2 | 3 | "GROUP")[]
    onChange: (value: (1 | 2 | 3 | "GROUP")[]) => void
}

const NetworkDistance: React.FC<MyCustomInputProps> = ({ label, value, onChange }) => {


const handleChange = (arg: 1 | 2 | 3 | "GROUP") => {
    let array = [...value]
    if(array.indexOf(arg) > -1){
        array.splice(array.indexOf(arg), 1)
    }else{
        array.push(arg)
    }
    onChange(array)
}


  return(
        <div>
            <div className="w-[400px]">
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <h1 style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal", fontWeight: "bold" }} className="text-gray-200">{label}</h1>
                </div>
                <div className="flex w-full mt-2 max-w-sm items-center space-x-2">
                    <Toggle
                        aria-label="Toggle 1st"
                        pressed={value.indexOf(1) > -1}
                        onClick={() => handleChange(1)}
                        className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600 data-[state=on]:bg-blue-600 data-[state=on]:text-white"
                    >
                        <div>1st</div>
                    </Toggle>
                    <Toggle
                        aria-label="Toggle 2nd"
                        pressed={value.indexOf(2) > -1}
                        onClick={() => handleChange(2)}
                        className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600 data-[state=on]:bg-blue-600 data-[state=on]:text-white"
                    >
                        <div>2nd</div>
                    </Toggle>
                    <Toggle
                        aria-label="Toggle 3rd"
                        pressed={value.indexOf(3) > -1}
                        onClick={() => handleChange(3)}
                        className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600 data-[state=on]:bg-blue-600 data-[state=on]:text-white"
                    >
                        <div>3rd</div>
                    </Toggle>
                    <Toggle
                        aria-label="Toggle Group"
                        pressed={value.indexOf("GROUP") > -1}
                        onClick={() => handleChange("GROUP")}
                        className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600 data-[state=on]:bg-blue-600 data-[state=on]:text-white"
                    >
                        <div>Group</div>
                    </Toggle>
                </div>
            </div>
        </div>
  )
}
export default NetworkDistance