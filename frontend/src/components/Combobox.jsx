import { useState, useRef, useEffect, useMemo } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { cn } from '../utils/cn';

const Combobox = ({ options, value, onChange, placeholder, className, required = false }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const wrapperRef = useRef(null);

    useEffect(() => {
        function handleClickOutside(event) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filteredOptions = useMemo(() => {
        return options.filter(opt => 
            opt.label.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [options, searchTerm]);

    const selectedOption = options.find(opt => String(opt.value) === String(value));

    return (
        <div className={cn("relative", className)} ref={wrapperRef}>
            {/* Hidden select for standard html form validation if required */}
            <select 
                value={value} 
                onChange={() => {}} 
                className="opacity-0 absolute inset-0 w-full h-full -z-10" 
                required={required}
                aria-hidden="true"
                tabIndex={-1}
            >
                <option value=""></option>
                {options.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
            </select>

            <div 
                className="w-full flex items-center justify-between border rounded outline-none transition-all cursor-pointer font-medium bg-white border-slate-200 hover:border-slate-300"
                onClick={() => {
                    setIsOpen(!isOpen);
                    setSearchTerm('');
                }}
            >
                <span className={cn("truncate px-3 py-2 text-sm", selectedOption ? "text-slate-900" : "text-slate-400 font-normal")}>
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                <div className="px-2">
                    <ChevronDown className={cn("w-4 h-4 transition-transform", isOpen ? "rotate-180 text-slate-900" : "text-slate-400")} />
                </div>
            </div>

            {isOpen && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                    <div className="flex items-center px-3 py-2 border-b border-slate-100 bg-slate-50/50">
                        <Search className="w-3.5 h-3.5 text-slate-400 mr-2 shrink-0" />
                        <input 
                            type="text"
                            className="w-full bg-transparent outline-none text-sm placeholder:text-slate-400"
                            placeholder="Search..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            autoFocus
                        />
                    </div>
                    <div className="max-h-48 overflow-y-auto">
                        {filteredOptions.length === 0 ? (
                            <div className="px-3 py-4 text-xs text-slate-400 text-center italic">No results found</div>
                        ) : (
                            <div className="py-1">
                                {filteredOptions.map(opt => (
                                    <div 
                                        key={opt.value}
                                        className={cn(
                                            "px-3 py-2 text-sm cursor-pointer hover:bg-slate-50 flex items-center justify-between transition-colors",
                                            String(value) === String(opt.value) ? "bg-slate-50 text-slate-900 font-bold" : "text-slate-600"
                                        )}
                                        onClick={() => {
                                            onChange(opt.value);
                                            setIsOpen(false);
                                            setSearchTerm('');
                                        }}
                                    >
                                        <span className="truncate">{opt.label}</span>
                                        {String(value) === String(opt.value) && <Check className="w-3.5 h-3.5 text-slate-900 shrink-0" />}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Combobox;