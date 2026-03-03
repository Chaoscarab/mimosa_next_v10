
import { Button } from "../ui/button"
import { ItemProperties } from "./ParameterItem"
import { ParameterProps, ParameterSearch } from "./parameterSearch"
import { X } from "lucide-react";
import { Separator } from "@radix-ui/react-separator";



const ParameterDisplay = (props: {fields: ParameterProps[], setSelectedParams: React.Dispatch<React.SetStateAction<ItemProperties[]>>, selectedParams: ItemProperties[] }) => {

 function removeSelectedParam(index: number) {
  props.setSelectedParams(selectedParams => selectedParams.filter((_, i) => i !== index));
}
    return (
        <div className="flex flex-col items-center w-full">
            <ParameterSearch parameters={props.fields} callback={props.setSelectedParams} selectedParams={props.selectedParams} />
            <Separator className="my-4 bg-gray-300 h-px w-full mt-2.5" />
            <div className="flex flex-row flex-wrap justify-star w-full">
                {props.selectedParams.map((item, index) => (
                    <div
                        key={index}
                        onClick={() => removeSelectedParam(index)}
                        className="flex items-center justify-between m-2 px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded-md transition-colors w-fit border border-gray-600 cursor-pointer"
                    >
                        <span className="text-gray-200">{item.label}</span>
                        <X size="1em" className="text-red-400 ml-2 hover:text-red-300" />
                    </div>
                ))}
            </div>
        </div>
    )
}

export default ParameterDisplay