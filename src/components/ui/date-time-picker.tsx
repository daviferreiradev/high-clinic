import React, { useEffect } from "react";
import DatePicker from "react-datepicker";
import { ptBR } from "date-fns/locale";
import "react-datepicker/dist/react-datepicker.css";
import { Calendar, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface DateTimePickerProps {
    selected?: Date | null;
    onChange: (date: Date | null) => void;
    placeholder?: string;
    className?: string;
    disabled?: boolean;
    id?: string;
}

export const DateTimePicker: React.FC<DateTimePickerProps> = ({
    selected,
    onChange,
    placeholder = "Selecione data e hora",
    className,
    disabled = false,
    id,
}) => {
    useEffect(() => {
        // Inject custom CSS for react-datepicker
        const style = document.createElement('style');
        style.textContent = `
            .react-datepicker-custom {
                font-family: inherit;
                border: 1px solid hsl(var(--border));
                border-radius: 8px;
                background-color: hsl(var(--background));
                color: hsl(var(--foreground));
                box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
            }

            .react-datepicker-custom .react-datepicker__header {
                background-color: hsl(var(--muted));
                border-bottom: 1px solid hsl(var(--border));
                border-top-left-radius: 8px;
                border-top-right-radius: 8px;
            }

            .react-datepicker-custom .react-datepicker__current-month {
                color: hsl(var(--foreground));
                font-weight: 600;
            }

            .react-datepicker-custom .react-datepicker__day-name {
                color: hsl(var(--muted-foreground));
                font-weight: 500;
            }

            .react-datepicker-custom .react-datepicker__day {
                color: hsl(var(--foreground));
                border-radius: 4px;
                margin: 2px;
            }

            .react-datepicker-custom .react-datepicker__day:hover {
                background-color: hsl(var(--accent));
                color: hsl(var(--accent-foreground));
            }

            .react-datepicker-custom .react-datepicker__day--selected {
                background-color: hsl(var(--primary));
                color: hsl(var(--primary-foreground));
            }

            .react-datepicker-custom .react-datepicker__day--keyboard-selected {
                background-color: hsl(var(--secondary));
                color: hsl(var(--secondary-foreground));
            }

            .react-datepicker-custom .react-datepicker__day--disabled {
                color: hsl(var(--muted-foreground));
                cursor: not-allowed;
            }

            .react-datepicker-custom .react-datepicker__time-container {
                border-left: 1px solid hsl(var(--border));
            }

            .react-datepicker-custom .react-datepicker__time-container .react-datepicker__time .react-datepicker__time-box {
                width: 100px;
            }

            .react-datepicker-custom .react-datepicker__time-list-item {
                color: hsl(var(--foreground));
                padding: 8px 16px;
            }

            .react-datepicker-custom .react-datepicker__time-list-item:hover {
                background-color: hsl(var(--accent));
                color: hsl(var(--accent-foreground));
            }

            .react-datepicker-custom .react-datepicker__time-list-item--selected {
                background-color: hsl(var(--primary));
                color: hsl(var(--primary-foreground));
                font-weight: 600;
            }

            .react-datepicker-custom .react-datepicker__navigation {
                top: 13px;
                line-height: 1.7rem;
                text-align: center;
                cursor: pointer;
                position: absolute;
                width: 0;
                padding: 0;
                border: 6px solid transparent;
                z-index: 1;
                height: 10px;
                width: 10px;
                text-indent: -999em;
                overflow: hidden;
            }

            .react-datepicker-custom .react-datepicker__navigation--previous {
                left: 10px;
                border-right-color: hsl(var(--muted-foreground));
            }

            .react-datepicker-custom .react-datepicker__navigation--next {
                right: 10px;
                border-left-color: hsl(var(--muted-foreground));
            }

            .react-datepicker-popper {
                z-index: 9999;
            }

            .react-datepicker-popper[data-placement^="top"] {
                margin-bottom: 8px;
            }

            .react-datepicker-custom .react-datepicker__triangle {
                display: none;
            }
        `;
        
        const existingStyle = document.getElementById('react-datepicker-custom-styles');
        if (!existingStyle) {
            style.id = 'react-datepicker-custom-styles';
            document.head.appendChild(style);
        }
        
        return () => {
            const styleElement = document.getElementById('react-datepicker-custom-styles');
            if (styleElement) {
                document.head.removeChild(styleElement);
            }
        };
    }, []);

    return (
        <div className="relative">
            <DatePicker
                id={id}
                selected={selected}
                onChange={onChange}
                showTimeSelect
                timeIntervals={15}
                timeCaption="Hora"
                dateFormat="dd/MM/yyyy HH:mm"
                timeFormat="HH:mm"
                locale={ptBR}
                placeholderText={placeholder}
                disabled={disabled}
                className={cn(
                    "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pr-12 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
                    className
                )}
                calendarClassName="react-datepicker-custom"
                popperClassName="react-datepicker-popper"
                popperPlacement="top-start"
                minDate={new Date()}
                showPopperArrow={false}
                autoComplete="off"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <div className="flex items-center space-x-1 text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    <Clock className="w-4 h-4" />
                </div>
            </div>
        </div>
    );
};
