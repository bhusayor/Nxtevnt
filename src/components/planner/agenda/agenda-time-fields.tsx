import { Input } from "@/components/ui/input";
import { agendaDateLabel, agendaDateTimeAt, type AgendaTimeEdit, type AgendaWindow } from "@/lib/event-agenda";

export function AgendaTimeFields({ window, edit, labels, onEdit }: {
  window?: AgendaWindow;
  edit?: AgendaTimeEdit;
  labels: [string, string];
  onEdit: (edit: AgendaTimeEdit) => void;
}) {
  return <div className="space-y-2">
    <div className="grid grid-cols-2 gap-2.5">
      {(["start", "end"] as const).map((edge, index) => {
        const value = window && agendaDateTimeAt(window[edge]);
        const date = edit?.edge === edge ? edit.date || value?.date : value?.date;
        return <div key={edge} className="min-w-0">
          <Input type="time" label={labels[index]} value={edit?.edge === edge ? edit.time : value?.time || ""}
            disabled={!window} onChange={(event) => onEdit({ edge, time: event.target.value, date })} className="min-w-0 px-2.5 tabular-nums" />
          {date && <p className="mt-1 text-[0.6875rem] text-text-tertiary">{agendaDateLabel(date)}</p>}
        </div>;
      })}
    </div>
    <p className="text-xs leading-5 text-text-secondary">Changing either time moves the whole selection and keeps activity lengths and gaps.</p>
  </div>;
}
