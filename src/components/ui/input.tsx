"use client";

import { forwardRef, useId, useState, type InputHTMLAttributes } from "react";
import { DateTimeControl } from "./date-time-control";

import { FormField, fieldControlStyles } from "@/components/ui/form-field";
import { cn } from "@/lib/utils/cn";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  helperText?: string;
  error?: string;
  success?: string;
  optional?: boolean;
  recommended?: boolean;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ id, label, helperText, error, success, optional, recommended, required, className, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const messageId = error || success || helperText ? `${inputId}-message` : undefined;
    const [numberEdit, setNumberEdit] = useState<{ text: string; value: number }>();
    const numeric = props.type === "number" || props.inputMode === "decimal" || props.inputMode === "numeric";
    const temporal = props.type === "date" || props.type === "time" || props.type === "datetime-local";
    const Control = temporal ? DateTimeControl : "input";

    return (
      <FormField
        id={inputId}
        label={label}
        helperText={helperText}
        error={error}
        success={success}
        optional={optional}
        recommended={recommended}
        required={required}
      >
        <Control
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={messageId}
          className={cn(
            fieldControlStyles,
            "h-10",
            error && "border-error focus:border-error focus:ring-error/12",
            success && "border-success focus:border-success focus:ring-success/12",
            className,
          )}
          {...props}
          {...(numeric ? {
            placeholder: props.placeholder ?? "0",
            value: numberEdit && Number(props.value) === numberEdit.value ? numberEdit.text : props.value === 0 || props.value === "0" ? "" : props.value,
            onFocus: (event: React.FocusEvent<HTMLInputElement>) => { event.currentTarget.select(); props.onFocus?.(event); },
            onClick: (event: React.MouseEvent<HTMLInputElement>) => { event.currentTarget.select(); props.onClick?.(event); },
            onChange: (event: React.ChangeEvent<HTMLInputElement>) => { setNumberEdit({ text: event.target.value, value: Number(event.target.value) }); props.onChange?.(event); },
          } : {})}
        />
      </FormField>
    );
  },
);

Input.displayName = "Input";
