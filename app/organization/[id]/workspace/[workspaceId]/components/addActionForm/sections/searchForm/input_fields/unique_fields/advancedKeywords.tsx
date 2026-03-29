import React from "react"
import { Input } from "../ui/input"

type AdvancedKeywordsValue = {
    first_name?: string
    last_name?: string
    title?: string
    company?: string
    school?: string
}

type AdvancedKeywordsProps = {
    label: string
    value: AdvancedKeywordsValue
    onChange: (value: AdvancedKeywordsValue) => void
}

const AdvancedKeywords: React.FC<AdvancedKeywordsProps> = ({ label, value, onChange }) => {

    const handleChange = (field: keyof AdvancedKeywordsValue, v: string) => {
        onChange({ ...value, [field]: v || undefined })
    }

    const fields: { key: keyof AdvancedKeywordsValue; label: string }[] = [
        { key: "first_name", label: "First Name" },
        { key: "last_name", label: "Last Name" },
        { key: "title", label: "Title" },
        { key: "company", label: "Company" },
        { key: "school", label: "School" },
    ]

    return (
        <div>
            <div className="w-[400px]">
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <h1 style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal", fontWeight: "bold" }} className="text-gray-200">{label}</h1>
                </div>
                <div className="flex flex-col w-full mt-2 max-w-sm space-y-2">
                    {fields.map((f) => (
                        <div key={f.key}>
                            <label className="block text-xs text-gray-400 mb-1">{f.label}</label>
                            <Input
                                type="text"
                                value={value[f.key] ?? ""}
                                onChange={(e) => handleChange(f.key, e.target.value)}
                                placeholder={f.label}
                                className="bg-gray-700 border-gray-600 text-gray-200 placeholder:text-gray-500"
                            />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
export default AdvancedKeywords
