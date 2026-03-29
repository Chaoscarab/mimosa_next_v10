import React from "react"
import { Switch } from "../ui/switch"
import EntitySearchSelector from "../../elements/EntitySearchSelector"

type ParamObj = { id: string; label: string }

type PostedByValue = {
    member?: ParamObj[]
    company?: ParamObj[]
    me?: boolean
    first_connections?: boolean
    people_you_follow?: boolean
}

type PostedByProps = {
    label: string
    value: PostedByValue
    onChange: (value: PostedByValue) => void
    mediaAccountId: string
    workspaceId: string
    userId: string
}

const PostedBy: React.FC<PostedByProps> = ({ label, value, onChange, mediaAccountId, workspaceId, userId }) => {

    const setSubField = (field: keyof PostedByValue, v: unknown) => {
        onChange({ ...value, [field]: v })
    }

    return (
        <div>
            <div className="w-[400px]">
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <h1 style={{ fontFamily: "'Inter', 'Inter Fallback'", fontStyle: "normal", fontWeight: "bold" }} className="text-gray-200">{label}</h1>
                </div>
                <div className="flex flex-col w-full mt-2 space-y-3">
                    {/* Boolean toggles */}
                    <div className="p-3 bg-gray-700 border border-gray-600 rounded-lg space-y-2">
                        <div className="flex items-center gap-4">
                            <label className="text-sm text-gray-300 flex-1">Me</label>
                            <Switch checked={value.me === true} onCheckedChange={(v) => setSubField('me', v || undefined)} />
                        </div>
                        <div className="flex items-center gap-4">
                            <label className="text-sm text-gray-300 flex-1">1st connections</label>
                            <Switch checked={value.first_connections === true} onCheckedChange={(v) => setSubField('first_connections', v || undefined)} />
                        </div>
                        <div className="flex items-center gap-4">
                            <label className="text-sm text-gray-300 flex-1">People you follow</label>
                            <Switch checked={value.people_you_follow === true} onCheckedChange={(v) => setSubField('people_you_follow', v || undefined)} />
                        </div>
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
export default PostedBy
