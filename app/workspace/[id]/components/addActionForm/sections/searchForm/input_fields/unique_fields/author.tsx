import React from "react"
import { Input } from "../ui/input"
import EntitySearchSelector from "../../elements/EntitySearchSelector"

type ParamObj = { id: string; label: string }

type AuthorValue = {
    member?: ParamObj[]
    company?: ParamObj[]
    keywords?: string
}

type AuthorProps = {
    label: string
    value: AuthorValue
    onChange: (value: AuthorValue) => void
    mediaAccountId: string
    workspaceId: string
    userId: string
}

const Author: React.FC<AuthorProps> = ({ label, value, onChange, mediaAccountId, workspaceId, userId }) => {

    const setSubField = (field: keyof AuthorValue, v: unknown) => {
        onChange({ ...value, [field]: v })
    }

    return (
        <div>
            <div className="w-[400px]">
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <h1 style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal", fontWeight: "bold" }} className="text-gray-200">{label}</h1>
                </div>
                <div className="flex flex-col w-full mt-2 space-y-3">
                    {/* Author keywords */}
                    <div>
                        <label className="block text-xs text-gray-400 mb-1">Author Keywords</label>
                        <Input
                            type="text"
                            value={value.keywords ?? ""}
                            onChange={(e) => setSubField('keywords', e.target.value || undefined)}
                            placeholder="e.g. CEO, Engineer"
                            className="bg-gray-700 border-gray-600 text-gray-200 placeholder:text-gray-500"
                        />
                    </div>

                    {/* Member search — full people search */}
                    <EntitySearchSelector
                        searchType="people"
                        label="Member"
                        selected={(value.member as ParamObj[]) ?? []}
                        onSelectionChange={(v) => setSubField('member', v)}
                        mediaAccountId={mediaAccountId}
                        workspaceId={workspaceId}
                        userId={userId}
                    />

                    {/* Company search — full company search */}
                    <EntitySearchSelector
                        searchType="company"
                        label="Company"
                        selected={(value.company as ParamObj[]) ?? []}
                        onSelectionChange={(v) => setSubField('company', v)}
                        mediaAccountId={mediaAccountId}
                        workspaceId={workspaceId}
                        userId={userId}
                    />
                </div>
            </div>
        </div>
    )
}
export default Author
