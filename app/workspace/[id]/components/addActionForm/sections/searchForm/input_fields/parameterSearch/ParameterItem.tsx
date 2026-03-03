  "use client"
  import {CommandItem } from "../ui/command"
import { Dispatch, SetStateAction, useEffect, useState } from "react";

export interface ItemProperties {
        label: string;
        field: string;
        type: "UniqueParam" | "InExParam" | "StringsArrParam" | "BoolParam" | "StringParam" | "MinMaxArr";
        needs_id?: "LOCATION" | "INDUSTRY" | "SCHOOL" | "COMPANY" | "DEPARTMENT" | "JOB_TITLE" | "ACCOUNT_LISTS" | "LEAD_LISTS" | "PERSONA" | "PEOPLE" | "GROUPS";
        suggested?: boolean;
  }


 export const ParameterItem = (props: {itemProperties: ItemProperties, callback: Dispatch<SetStateAction<ItemProperties[]>>, selectedParams: ItemProperties[]}) => {
    const {itemProperties, selectedParams, callback} = props

    return (
        <CommandItem className="text-gray-200 hover:bg-gray-600 aria-selected:bg-gray-600">
            <button
                style={{ width: "100%", height: "100%", background: "none", border: "none", padding: 0, margin: 0, textAlign: "inherit" }}
                className="text-gray-200"
                onClick={() => {
                    callback(prev => {
                        if (!prev.some(p => p.field === itemProperties.field)) {
                            return [...prev, itemProperties];
                        }
                        return prev;
                    });
                }}
            >
                {itemProperties.label}
            </button>
  
</CommandItem>
        
    )
  }
