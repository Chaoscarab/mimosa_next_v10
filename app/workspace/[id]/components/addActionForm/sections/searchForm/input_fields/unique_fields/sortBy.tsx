import React from "react"
import { Toggle } from "../ui/toggle"

type SortByProps = {
    label: string
    value: "relevance" | "date" | undefined
    onChange: (value: "relevance" | "date" | undefined) => void
}

const SortBy: React.FC<SortByProps> = ({ label, value, onChange }) => {

    const handleChange = (option: "relevance" | "date") => {
        onChange(value === option ? undefined : option)
    }

    return (
        <div>
            <div className="w-[400px]">
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <h1 style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal", fontWeight: "bold" }} className="text-gray-200">{label}</h1>
                </div>
                <div className="flex w-full mt-2 max-w-sm items-center space-x-2">
                    <Toggle
                        aria-label="Toggle Relevance"
                        pressed={value === "relevance"}
                        onClick={() => handleChange("relevance")}
                        className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600 data-[state=on]:bg-blue-600 data-[state=on]:text-white"
                    >
                        <div>Relevance</div>
                    </Toggle>
                    <Toggle
                        aria-label="Toggle Date"
                        pressed={value === "date"}
                        onClick={() => handleChange("date")}
                        className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600 data-[state=on]:bg-blue-600 data-[state=on]:text-white"
                    >
                        <div>Date</div>
                    </Toggle>
                </div>
            </div>
        </div>
    )
}
export default SortBy
