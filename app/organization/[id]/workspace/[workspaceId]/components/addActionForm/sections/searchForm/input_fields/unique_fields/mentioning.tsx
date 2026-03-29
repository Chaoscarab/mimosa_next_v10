import React from "react"
import EntitySearchSelector from "../../elements/EntitySearchSelector"

type ParamObj = { id: string; label: string }

type MentioningValue = {
    member?: ParamObj[]
    company?: ParamObj[]
}

type MentioningProps = {
    label: string
    value: MentioningValue
    onChange: (value: MentioningValue) => void
    mediaAccountId: string
    workspaceId: string
    userId: string
}

const Mentioning: React.FC<MentioningProps> = ({ label, value, onChange, mediaAccountId, workspaceId, userId }) => {

    const setSubField = (field: keyof MentioningValue, v: unknown) => {
        onChange({ ...value, [field]: v })
    }

    return (
        <div>
            <div className="w-[400px]">
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <h1 style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal", fontWeight: "bold" }} className="text-gray-200">{label}</h1>
                </div>
                <div className="flex flex-col w-full mt-2 space-y-3">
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
export default Mentioning
