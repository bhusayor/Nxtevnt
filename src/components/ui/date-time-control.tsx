"use client";

import { forwardRef, useEffect, useId, useRef, useState, type ChangeEvent, type InputHTMLAttributes } from "react";
import { EventDatePicker, EventTimePicker } from "@/components/planner/event-date-time-fields";

export const DateTimeControl = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ type = "date", value, defaultValue, onChange, id, className, disabled, min, max, required, ...props }, ref) => {
    const generated = useId();
    const controlId = id ?? generated;
    const input = useRef<HTMLInputElement | null>(null);
    const [local, setLocal] = useState(String(defaultValue ?? ""));
    const current = String(value ?? local);
    useEffect(() => {
      const tooEarly = min !== undefined && current && current < String(min);
      const tooLate = max !== undefined && current && current > String(max);
      input.current?.setCustomValidity(tooEarly ? "Choose a value on or after the earliest allowed date or time." : tooLate ? "Choose a value on or before the latest allowed date or time." : "");
    }, [current, min, max]);
    function change(next: string) {
      const target = input.current;
      if (!target) return;
      target.value = next;
      setLocal(next);
      onChange?.({ target, currentTarget: target, type: "change" } as ChangeEvent<HTMLInputElement>);
    }
    const date = type === "datetime-local" ? current.split("T")[0] : current;
    const time = type === "datetime-local" ? current.split("T")[1] ?? "" : current;
    const label = props["aria-label"] ?? props.title;
    return <div className={type === "datetime-local" ? "grid grid-cols-2 gap-3" : "min-w-0"}>
      <input {...props} type="text" ref={node => { input.current = node; if (typeof ref === "function") ref(node); else if (ref) ref.current = node; }}
        tabIndex={-1} aria-hidden="true" className="sr-only" disabled={disabled} required={required}
        value={current} onChange={() => {}} onInvalid={event => { event.preventDefault(); document.getElementById(controlId)?.focus(); }} />
      {type !== "time" && <EventDatePicker id={controlId} label="" value={date} allowPast min={min === undefined ? undefined : String(min).split("T")[0]} max={max === undefined ? undefined : String(max).split("T")[0]} disabled={disabled} required={false}
        ariaLabel={label} triggerClassName={className} onChange={next => change(type === "datetime-local" ? `${next}T${time || "09:00"}` : next)} />}
      {type !== "date" && <EventTimePicker id={type === "time" ? controlId : `${controlId}-time`} label="" value={time} disabled={disabled} ariaLabel={label ? `${label}${type === "datetime-local" ? " time" : ""}` : undefined} triggerClassName={className}
        onChange={next => change(type === "datetime-local" ? `${date || new Date().toLocaleDateString("sv-SE")}T${next}` : next)} />}
      {current && !required && !disabled && <button type="button" aria-label={`Clear ${label || (type === "time" ? "time" : "date")}`} className="justify-self-start rounded-md px-2 text-sm font-medium text-text-secondary hover:bg-background-subtle" onClick={() => change("")}>Clear</button>}
    </div>;
  },
);
DateTimeControl.displayName = "DateTimeControl";
