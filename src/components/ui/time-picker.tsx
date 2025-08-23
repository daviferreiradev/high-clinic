import React, { useEffect } from "react";
import DatePicker from "react-datepicker";
import { ptBR } from "date-fns/locale";
import "react-datepicker/dist/react-datepicker.css";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface TimePickerProps {
    selected?: Date | null;
    onChange: (date: Date | null) => void;
    placeholder?: string;
    className?: string;
    disabled?: boolean;
    id?: string;
}

export const TimePicker: React.FC<TimePickerProps> = ({
    selected,
    onChange,
    placeholder = "Selecione horário",
    className,
    disabled = false,
    id,
}) => {
    useEffect(() => {
        // Inject custom CSS for react-datepicker
        const style = document.createElement('style');
        style.textContent = `
            .react-datepicker-time-custom {
                font-family: inherit;
                border: 1px solid hsl(var(--border));
                border-radius: 8px;
                background-color: hsl(var(--background));
                color: hsl(var(--foreground));
                box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
            }

            .react-datepicker-time-custom .react-datepicker__header {
                background-color: hsl(var(--muted));
                border-bottom: 1px solid hsl(var(--border));
                border-top-left-radius: 8px;
                border-top-right-radius: 8px;
            }

            .react-datepicker-time-custom .react-datepicker__time-container .react-datepicker__time .react-datepicker__time-box {
                width: 100%;
                margin: 0;
                text-align: left;
            }

            .react-datepicker-time-custom .react-datepicker__time-container .react-datepicker__time .react-datepicker__time-box ul.react-datepicker__time-list {
                padding-left: 0;
                padding-right: 0;
                width: 100%;
            }

            .react-datepicker-time-custom .react-datepicker__time-container .react-datepicker__time .react-datepicker__time-box ul.react-datepicker__time-list li.react-datepicker__time-list-item {
                height: auto;
                padding: 5px 10px;
                white-space: nowrap;
            }

            .react-datepicker-time-custom .react-datepicker__time-container .react-datepicker__time .react-datepicker__time-box ul.react-datepicker__time-list li.react-datepicker__time-list-item:hover {
                background-color: hsl(var(--muted));
            }

            .react-datepicker-time-custom .react-datepicker__time-container .react-datepicker__time .react-datepicker__time-box ul.react-datepicker__time-list li.react-datepicker__time-list-item--selected {
                background-color: hsl(var(--primary));
                color: hsl(var(--primary-foreground));
                font-weight: 600;
            }

            .react-datepicker-time-popper {
                z-index: 9999;
            }

            .react-datepicker-time-popper[data-placement^="top"] {
                margin-bottom: 8px;
            }

            .react-datepicker-time-custom .react-datepicker__triangle {
                display: none;
            }

            /* Force full width for time picker input */
            .react-datepicker__input-time-container {
                width: 100% !important;
            }

            .react-datepicker-time-picker-input {
                width: 100% !important;
            }

            /* Additional rules to force full width for react-datepicker wrapper */
            .react-datepicker-wrapper {
                width: 100% !important;
                display: block !important;
            }

            .react-datepicker__input-container {
                width: 100% !important;
                display: block !important;
            }

            .react-datepicker__input-container input {
                width: 100% !important;
            }
        `;
        
        const existingStyle = document.getElementById('react-datepicker-time-custom-styles');
        if (!existingStyle) {
            style.id = 'react-datepicker-time-custom-styles';
            document.head.appendChild(style);
        }
        
        return () => {
            const styleElement = document.getElementById('react-datepicker-time-custom-styles');
            if (styleElement) {
                document.head.removeChild(styleElement);
            }
        };
    }, []);

    return (
        <div className="relative w-full">
            <DatePicker
                id={id}
                selected={selected}
                onChange={onChange}
                showTimeSelect
                showTimeSelectOnly
                timeIntervals={15}
                timeCaption="Hora"
                timeFormat="HH:mm"
                dateFormat="HH:mm"
                locale={ptBR}
                placeholderText={placeholder}
                disabled={disabled}
                className={cn(
                    "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 react-datepicker-time-picker-input",
                    className
                )}
                calendarClassName="react-datepicker-time-custom"
                popperClassName="react-datepicker-time-popper"
                popperPlacement="top-start"
                showPopperArrow={false}
                autoComplete="off"
                wrapperClassName="w-full"
            />
            <Clock className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4 pointer-events-none" />
        </div>
    );
};
