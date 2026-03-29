import { Input } from "./ui/input"

type MyCustomInputProps = {
    label: string
    value: string
    onChange: (value: string) => void,
}

const StringField: React.FC<MyCustomInputProps> = ({ label, value, onChange}) => {

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        onChange(event.target.value);
      };

  return(
        <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-300">{label}</label>
            <Input 
              placeholder={`${label}`} 
              value={value} 
              type="text" 
              onChange={handleChange}
              className="bg-gray-700 border-gray-600 text-gray-200 placeholder:text-gray-500 focus:ring-blue-500 focus:border-blue-500"
            />
        </div>
  )
}
export default StringField