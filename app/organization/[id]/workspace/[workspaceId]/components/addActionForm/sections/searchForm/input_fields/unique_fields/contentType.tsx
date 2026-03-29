import React from "react"
import { Toggle } from "../ui/toggle"

type ContentTypeValue = "videos" | "images" | "live_videos" | "collaborative_articles" | "documents"

type ContentTypeProps = {
    label: string
    value: ContentTypeValue | undefined
    onChange: (value: ContentTypeValue | undefined) => void
}

const options: { key: ContentTypeValue; label: string }[] = [
    { key: "videos", label: "Videos" },
    { key: "images", label: "Images" },
    { key: "live_videos", label: "Live Videos" },
    { key: "collaborative_articles", label: "Articles" },
    { key: "documents", label: "Documents" },
]

const ContentType: React.FC<ContentTypeProps> = ({ label, value, onChange }) => {

    const handleChange = (option: ContentTypeValue) => {
        onChange(value === option ? undefined : option)
    }

    return (
        <div>
            <div className="w-[400px]">
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <h1 style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal", fontWeight: "bold" }} className="text-gray-200">{label}</h1>
                </div>
                <div className="flex w-full mt-2 max-w-sm items-center flex-wrap gap-2">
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
export default ContentType
