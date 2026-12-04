import type { AgendaActivity, AgendaTrack, AgendaVisibility } from "./event-agenda";
import type { PlannerEvent } from "./planner-events";

export function withReviewAgenda(event: PlannerEvent): PlannerEvent {
  if (event.id !== "business-demo:event-traditional" || event.sections.agenda.length || event.agendaTimeChanges?.length) return event;
  function activity(id: string, title: string, time: string, duration: number, track: AgendaTrack, visibility: AgendaVisibility, location: string, vendorTeam?: string): AgendaActivity {
    return { id: `${event.id}:agenda:${id}`, title, time, agenda: { track, date: event.date, dayOffset: 0, duration, visibility, location, vendorTeam, updatedAt: event.createdAt } };
  }
  const agenda = [
    activity("welcome", "Doors open & welcome drinks", "16:00", 30, "program", "guests", "Entrance"),
    activity("introductions", "Welcome & introductions", "16:30", 15, "program", "guests", "Main hall"),
    activity("entrance", "Couple entrance", "16:45", 15, "program", "guests", "Main hall"),
    activity("dinner", "Dinner service", "17:00", 60, "program", "guests", "Main hall"),
    activity("speeches", "Speeches & toasts", "18:00", 30, "program", "guests", "Stage"),
    activity("dance", "First dance", "18:30", 15, "program", "guests", "Dance floor"),
    activity("music", "Open dance floor", "18:45", 90, "program", "guests", "Dance floor"),
    activity("departure", "Guest departure", "20:15", 15, "program", "guests", "Entrance"),
    activity("catering", "Catering load-in", "13:00", 60, "vendor", "vendors", "Loading bay", "Catering team"),
    activity("sound", "Sound check", "14:30", 45, "vendor", "planner", "Stage"),
    activity("makeup", "Hair & makeup", "10:00", 120, "ready", "priority", "Bridal suite"),
    activity("portraits", "Couple portraits", "14:00", 45, "ready", "client", "Courtyard"),
  ];
  return { ...event, sections: { ...event.sections, agenda } };
}
