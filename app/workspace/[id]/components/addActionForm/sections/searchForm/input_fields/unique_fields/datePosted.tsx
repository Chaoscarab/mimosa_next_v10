import React from "react"
import { Toggle } from "../ui/toggle"

type DatePostedProps = {
    label: string
    value: "past_day" | "past_week" | "past_month" | undefined
    onChange: (value: "past_day" | "past_week" | "past_month" | undefined) => void
}

const options: { key: "past_day" | "past_week" | "past_month"; label: string }[] = [
    { key: "past_day", label: "Past 24h" },
    { key: "past_week", label: "Past week" },
    { key: "past_month", label: "Past month" },
]

const DatePosted: React.FC<DatePostedProps> = ({ label, value, onChange }) => {

    const handleChange = (option: "past_day" | "past_week" | "past_month") => {
        onChange(value === option ? undefined : option)
    }

    return (
        <div>
            <div className="w-[400px]">
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <h1 style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal", fontWeight: "bold" }} className="text-gray-200">{label}</h1>
                </div>
                <div className="flex w-full mt-2 max-w-sm items-center space-x-2">
                    {options.map((opt) => (
                        <Toggle
                            key={opt.key}
                            aria-label={`Toggle ${opt.label}`}
                            pressed={value === opt.key}
                            onClick={() => handleChange(opt.key)}
                            className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600 data-[state=on]:bg-blue-600 data-[state=on]:text-white"
                        >
                            <div>{opt.label}</div>
                        </Toggle>
                    ))}
                </div>
            </div>
        </div>
    )
}
export default DatePosted
