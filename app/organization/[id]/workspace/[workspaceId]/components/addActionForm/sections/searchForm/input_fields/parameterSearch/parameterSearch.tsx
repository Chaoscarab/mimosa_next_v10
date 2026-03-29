"use client"

import { Dispatch, SetStateAction } from "react";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, 
         CommandItem, CommandList, CommandSeparator, CommandShortcut } from "../ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover"
import { ItemProperties } from "./ParameterItem";
import { ParameterItem } from "./ParameterItem";
import { Button } from "../ui/button";


export interface ParameterProps {
        label: string;
        field: string;
        type: "UniqueParam" | "InExParam" | "StringsArrParam" | "BoolParam" | "StringParam" | "MinMaxArr";
        needs_id?: "LOCATION" | "INDUSTRY" | "SCHOOL" | "COMPANY" | "DEPARTMENT" | "JOB_TITLE" | "ACCOUNT_LISTS" | "LEAD_LISTS" | "PERSONA" | "PEOPLE" | "GROUPS";
        suggested?: boolean;
    }

export const ParameterSearch = (props: {parameters: ParameterProps[], callback: Dispatch<SetStateAction<ItemProperties[]>>, selectedParams: ItemProperties[] }) => {

    const {parameters, callback, selectedParams} = props
    

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    className="flex flex-row w-fit gap-2 bg-gray-700 rounded-md hover:bg-gray-600 items-center p-2 cursor-pointer border-gray-600 text-gray-200"
                    >
                        <span className="flex-1 flex items-center justify-center font-semibold text-gray-200">Add Filters</span>
                    </Button>
            </PopoverTrigger>
            <PopoverContent className="bg-gray-700 border-gray-600">
                <Command className="bg-gray-700">
                    <CommandInput placeholder="Type a command or search..." className="bg-gray-700 text-gray-200 border-gray-600" />
                    <CommandList className="bg-gray-700">
                        <CommandEmpty className="text-gray-400">No results found.</CommandEmpty>
                        <CommandGroup heading="Suggestions" className="text-gray-200">
                            { parameters
                                .filter(item => item.suggested)
                                .filter(item => !selectedParams.some(selected => selected.field === item.field))
                                .map(item => (
                                    <ParameterItem key={item.field} itemProperties={item} callback={callback} selectedParams={selectedParams} />
                                ))
                            }
                        </CommandGroup>
                        <CommandSeparator className="bg-gray-600" />
                        <CommandGroup heading="Filters" className="text-gray-200">
                             { parameters
                                .filter(item => !item.suggested)
                                .filter(item => !selectedParams.some(selected => selected.field === item.field))
                                .map(item => (
                                    <ParameterItem key={item.field} itemProperties={item} callback={callback} selectedParams={selectedParams} />
                                ))
                            }
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}


/*

*/