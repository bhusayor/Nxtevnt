import { guideLessons, type GuideLesson } from "./planner-guide";
export type GuideVideo = { src: string; captions?: string; poster?: string };
// Add the final recording and caption URLs here as lessons are produced.
export const guideVideos: Partial<Record<string, GuideVideo>> = {};
export type LessonPreview = { heading: string; rows: string[][]; action: string };
const previews: Record<string, LessonPreview[]> = {
  create: [
    { heading: "Create your event", rows: [["Event name", "Adaeze & Tobi"], ["Event type", "Wedding"], ["Date & city", "20 Dec · Lagos"]], action: "Continue" },
    { heading: "A starting point", rows: [["Budget template", "Wedding essentials"], ["Milestones", "Full planning journey"], ["Client", "Adaeze Okonkwo"]], action: "Review event" },
    { heading: "Review & create", rows: [["Event", "Adaeze & Tobi"], ["Plan", "Review your event tier"], ["Credits", "Check before creating"]], action: "Create event" },
  ],
  client: [
    { heading: "Add your client", rows: [["Name", "Adaeze Okonkwo"], ["Email", "adaeze@example.test"], ["Phone", "Add a contact number"]], action: "Save client" },
    { heading: "Connect the event", rows: [["Client", "Adaeze Okonkwo"], ["Event", "Adaeze & Tobi"], ["Link", "Use the same client record"]], action: "Save details" },
    { heading: "Keep in touch", rows: [["Contact", "Review client details"], ["Events", "See linked celebrations"], ["Follow-up", "Keep the next step clear"]], action: "Open client" },
  ],
  team: [
    { heading: "Your team", rows: [["Name", "Kemi Adeyemi"], ["Role", "Assistant"], ["Email", "kemi@example.test"]], action: "Add staff" },
    { heading: "Roles & permissions", rows: [["Role", "Coordinator"], ["Guests", "Can manage"], ["Tasks", "Can manage"]], action: "Save permissions" },
    { heading: "Make ownership clear", rows: [["Event lead", "Ada Nwosu"], ["Task", "Confirm vendor arrival"], ["Assigned to", "Kemi Adeyemi"]], action: "Save task" },
  ],
  budget: [
    { heading: "Your event budget", rows: [["Client budget", "NGN 10,000,000"], ["Currency", "NGN"], ["Budget groups", "Start with a template"]], action: "Save budget" },
    { heading: "Add a budget item", rows: [["Group", "Decor & Styling"], ["Item", "Reception florals"], ["Budgeted", "NGN 900,000"]], action: "Save item" },
    { heading: "Keep payments together", rows: [["Invoice", "Attach vendor document"], ["Payment due", "Choose a date"], ["Receipt", "Record against this item"]], action: "Open payment details" },
  ],
  tasks: [
    { heading: "Plan the work", rows: [["Milestones", "Choose a starting template"], ["Task", "Confirm the venue"], ["Event", "Adaeze & Tobi"]], action: "Add task" },
    { heading: "Assign the next step", rows: [["Task owner", "Ada Nwosu"], ["Due", "Choose a date"], ["Priority", "Keep the team aligned"]], action: "Save task" },
    { heading: "Review & complete", rows: [["Overview", "Upcoming tasks"], ["Status", "Work completed"], ["Action", "Complete from the task"]], action: "Complete task" },
  ],
  notes: [
    { heading: "Keep the brief close", rows: [["Notes", "What matters to the client"], ["Topic", "Guest experience"], ["Detail", "Write the working plan"]], action: "Save note" },
    { heading: "Ask the right questions", rows: [["Questionnaire", "Choose a template"], ["Edit", "Tailor the questions"], ["Share", "Save and send"]], action: "Open questionnaire" },
    { heading: "Record a decision", rows: [["Decision", "Reception palette approved"], ["Who & how", "Client · in the app"], ["History", "Keep earlier decisions"]], action: "View decision log" },
  ],
  vendors: [
    { heading: "Find your people", rows: [["Vendor", "Eden Bloom Styling"], ["Service", "Decor & Florals"], ["Location", "Lagos"]], action: "View profile" },
    { heading: "Narrow your list", rows: [["Services", "Choose multiple categories"], ["Location", "Choose a city"], ["View", "Cards or List"]], action: "Show vendors" },
    { heading: "Review the quote", rows: [["Quote", "Check the agreed scope"], ["Event", "Choose the right budget"], ["Status", "Booked after acceptance"]], action: "Accept and add to event" },
  ],
  invoice: [
    { heading: "Your planning fee", rows: [["Agreed fee", "NGN 2,000,000"], ["Paid", "NGN 1,200,000"], ["Balance", "NGN 800,000"]], action: "Create invoice" },
    { heading: "Prepare the invoice", rows: [["Title", "Planning fee · balance"], ["Amount", "NGN 800,000"], ["Due date", "Choose a date"]], action: "Save invoice" },
    { heading: "Track money received", rows: [["Share", "Copy the invoice link"], ["Payment", "Record money received"], ["Earnings", "Updates from the same fee"]], action: "Record payment" },
  ],
  guests: [
    { heading: "Build your guest list", rows: [["Name", "Ada Okeke"], ["Guest type", "Adult"], ["Together?", "Use Add a group"]], action: "Add guest" },
    { heading: "Invite & collect replies", rows: [["RSVP", "Tailor the questions"], ["Invitation", "Choose your channels"], ["Link", "Personal to each guest"]], action: "Compose invitation" },
    { heading: "Ready for arrival", rows: [["Final numbers", "Adults & children"], ["Seating", "Assign tables"], ["Check-in", "Welcome each guest"]], action: "Open check-in" },
  ],
  agenda: [
    { heading: "Shape the day", rows: [["Agenda", "Start from a template"], ["Activity", "Guest arrival"], ["Time", "16:00"]], action: "Add activity" },
    { heading: "Give each moment an owner", rows: [["Activity", "Welcome remarks"], ["Responsible", "Bayo the MC"], ["Location", "Reception hall"]], action: "Save activity" },
    { heading: "Share the right version", rows: [["Client view", "Check visibility"], ["Vendor view", "Check timings"], ["Schedule", "Review before sharing"]], action: "Open timeline" },
  ],
  leads: [
    { heading: "Add a free lead", rows: [["Event name", "Ngozi’s wedding"], ["Status", "Enquiry"], ["Client", "Search or add new"]], action: "Save lead" },
    { heading: "Keep the conversation moving", rows: [["Your fee", "Agree the planning fee"], ["Follow-up", "One thing, one date"], ["Questionnaire", "Share one with the client"]], action: "Save next step" },
    { heading: "The client books", rows: [["Record", "Same lead, same page"], ["Review", "Confirm the event details"], ["Credits", "Used on conversion"]], action: "Convert to an event" },
  ],
  design: [
    { heading: "Start a mood board", rows: [["Board", "Reception inspiration"], ["Visibility", "Draft"], ["Images", "Add the look and details"]], action: "Create board" },
    { heading: "Share the direction", rows: [["Board", "Review the full collection"], ["Visibility", "Live with client"], ["Client", "Can now review images"]], action: "Share with client" },
    { heading: "Make feedback specific", rows: [["Like", "A light preference"], ["Comment", "Discuss the image"], ["Approve", "Records a decision"]], action: "Open image review" },
  ],
  files: [
    { heading: "Keep the paperwork organised", rows: [["Folder", "Contracts"], ["Document", "Venue agreement"], ["Event", "Adaeze & Tobi"]], action: "Open folder" },
    { heading: "See where storage goes", rows: [["View", "List"], ["Folder", "File count & size"], ["Updated", "Check the latest changes"]], action: "Switch to List" },
    { heading: "Review your storage", rows: [["Storage", "Check the event meter"], ["Duplicates", "Review unused copies"], ["Important files", "Keep the agreed versions"]], action: "Review files" },
  ],
  control: [
    { heading: "Set up the control room", rows: [["Event", "Premium"], ["Tab", "Add Control room"], ["Posts", "Guests, venue, security"]], action: "Set up posts" },
    { heading: "Plan for the day", rows: [["Point person", "Choose who owns this post"], ["Who to call", "Add contact numbers"], ["Backup", "Write what to do"]], action: "Save post" },
    { heading: "Your crew, connected", rows: [["Phone preview", "Check what the crew sees"], ["Access", "Public or passcode"], ["Status", "Fine · Watching · Help now"]], action: "Go live" },
  ],
  reviews: [
    { heading: "After the celebration", rows: [["Clients", "Find the client record"], ["Event", "Review the finished event"], ["Next step", "Ask for their experience"]], action: "Open client" },
    { heading: "Ask for a review", rows: [["Link", "Personal to this client"], ["Share", "Copy the review link"], ["Response", "One review per request"]], action: "Copy review link" },
    { heading: "Let good work speak", rows: [["Reviews", "Read the client’s feedback"], ["Average", "See the overall rating"], ["Profile", "Keep your public page current"]], action: "View client reviews" },
  ],
};
export function guidePreview(lesson: GuideLesson) { return previews[lesson.id] || lesson.steps.map((step, index) => ({ heading: lesson.title, rows: [[`Step ${index + 1}`, step]], action: "Continue" })); }
export function nextGuideLesson(id: string) { const index = guideLessons.findIndex(lesson => lesson.id === id), current = guideLessons[index], next = guideLessons[index + 1]; return current && next?.level === current.level ? next : null; }
