import React from "react"
import { Toggle } from "../ui/toggle"

type OpenToProps = {
    label: string
    value: ("proBono" | "boardMember")[]
    onChange: (value: ("proBono" | "boardMember")[]) => void
}

const OpenTo: React.FC<OpenToProps> = ({ label, value, onChange }) => {

    const handleChange = (arg: "proBono" | "boardMember") => {
        const array = [...value]
        const idx = array.indexOf(arg)
        if (idx > -1) {
            array.splice(idx, 1)
        } else {
            array.push(arg)
        }
        onChange(array)
    }

    return (
        <div>
            <div className="w-[400px]">
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <h1 style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal", fontWeight: "bold" }} className="text-gray-200">{label}</h1>
                </div>
                <div className="flex w-full mt-2 max-w-sm items-center space-x-2">
                    <Toggle
                        aria-label="Toggle Pro Bono"
                        pressed={value.indexOf("proBono") > -1}
                        onClick={() => handleChange("proBono")}
                        className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600 data-[state=on]:bg-blue-600 data-[state=on]:text-white"
                    >
                        <div>Pro Bono</div>
                    </Toggle>
                    <Toggle
                        aria-label="Toggle Board Member"
                        pressed={value.indexOf("boardMember") > -1}
                        onClick={() => handleChange("boardMember")}
                        className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600 data-[state=on]:bg-blue-600 data-[state=on]:text-white"
                    >
                        <div>Board Member</div>
                    </Toggle>
                </div>
            </div>
        </div>
    )
}
export default OpenTo
