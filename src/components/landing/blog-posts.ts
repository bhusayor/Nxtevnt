export type BlogPost = {
  slug: string;
  category: string;
  title: string;
  description: string;
  image: { src: string; alt: string };
  sections: readonly { heading: string; paragraphs: readonly string[] }[];
  resource: { href: string; label: string };
};

export const blogPosts: readonly BlogPost[] = [
  {
    slug: "how-to-build-an-event-budget",
    category: "Budget",
    title: "How to build an event budget before you book",
    description: "Start with a spending limit, get comparable quotes and see how much is due before the day.",
    image: { src: "/images/auth/gala-dinner.jpg", alt: "A reception table set with flowers, glassware and place settings" },
    sections: [
      {
        heading: "Set a limit and a working guest count",
        paragraphs: [
          "Agree on the total you can spend and who can approve changes. Then choose a working guest count, even if the names are still coming in. Ask for quotes at that count and check what the vendor would charge if it changed.",
          "Put the costs you already know at the top of your worksheet. Give venue, food, staffing and transport separate lines so you can see which choices are using up the budget.",
        ],
      },
      {
        heading: "Check what the quote covers",
        paragraphs: [
          "Two venue quotes can look similar until you ask about chairs, cleaning and extra hours. Compare the total for the same scope and make a note of any extras you would need to buy elsewhere.",
          "Keep a line for changes. Before using it, look at what is already committed and decide whether you want to cut an expense or raise the total.",
        ],
      },
      {
        heading: "Write down when each payment is due",
        paragraphs: [
          "For every booking, list the deposit, later instalments and final balance with their dates. Keep the quote and receipt with that line so you can see what was agreed and what has been paid.",
          "Review payments by due date before you commit to something new. Several deposits landing in the same week can affect the order in which you book.",
        ],
      },
    ],
    resource: { href: "/cost-guide#budget-worksheet", label: "Open the budget worksheet" },
  },
  {
    slug: "what-to-ask-before-booking-a-vendor",
    category: "Vendors",
    title: "What to ask before booking an event vendor",
    description: "Give vendors the same brief, clarify the extras and keep a record of what you agree.",
    image: { src: "/images/vendors/catering.jpg", alt: "A caterer’s buffet set up for an evening event" },
    sections: [
      {
        heading: "Send the same brief to each vendor",
        paragraphs: [
          "Include your date, venue, guest count and the service you need. Be specific about the time you want them on site and the time guests arrive. Flag venue restrictions, such as a narrow delivery window or a sound cutoff.",
          "Ask vendors to break out their costs. For catering, that could include the meal, service staff, serving equipment, delivery and collection. Comparing those lines will make it easier to spot a gap in a quote.",
        ],
      },
      {
        heading: "Find out how they handle changes",
        paragraphs: [
          "Ask when they need your final headcount, how they price overtime, and what happens if the date changes. For work that depends on equipment or a lead team member, ask who takes over if something goes wrong on the day.",
        ],
      },
      {
        heading: "Confirm the agreement in writing",
        paragraphs: [
          "Before paying a deposit, check that the final quote or agreement includes the service, quantities, arrival time and payment dates. Save it with the vendor’s event-day contact so your team knows whom to call.",
        ],
      },
    ],
    resource: { href: "/directory", label: "Browse the directory" },
  },
  {
    slug: "how-to-send-invitations-and-track-rsvps",
    category: "Guests",
    title: "How to send invitations and keep track of RSVPs",
    description: "Get the names right, ask for the details you’ll use and follow up with guests who haven’t replied.",
    image: { src: "/images/auth/nigerian-traditional-wedding.jpg", alt: "A couple on the dance floor at their traditional wedding" },
    sections: [
      {
        heading: "Build one guest list",
        paragraphs: [
          "Start with names and a way to reach each guest. Keep couples and families in groups, with each invited person listed separately. Decide which guests can bring someone and check that the message makes the invitation clear.",
          "Send yourself a test on your phone. Open the RSVP link and check that the date, venue, dress code and deadline are easy to find.",
        ],
      },
      {
        heading: "Ask questions you’ll act on",
        paragraphs: [
          "Ask who is coming before you ask about meal choices, dietary needs or accessibility. Give guests a way to reply for the people included in their invitation. Set your deadline before the venue or caterer needs final numbers so you have time to follow up.",
        ],
      },
      {
        heading: "Follow up with the people you’re waiting on",
        paragraphs: [
          "Send a short reminder with the same RSVP link and deadline. If someone replies by phone or in a message, record the answer on the guest list. When the deadline passes, use the confirmed count for catering, seating and check-in.",
        ],
      },
    ],
    resource: { href: "/#guests", label: "Explore guest websites and RSVPs" },
  },
  {
    slug: "build-an-event-day-run-sheet",
    category: "Event day",
    title: "Build a run sheet your crew can use",
    description: "Put timings, responsibilities and backup plans where your crew can find them on the day.",
    image: { src: "/images/landing/audiences/planner.webp", alt: "Two event coordinators setting up a registration desk" },
    sections: [
      {
        heading: "Start with doors open",
        paragraphs: [
          "Work back from guest arrival. Leave time for deliveries, setup, the sound check and a team briefing. After doors open, list the moments that need a cue, such as dinner service, a speech or a room change. Record the time, location and person responsible for each item.",
        ],
      },
      {
        heading: "Write down who makes the call",
        paragraphs: [
          "Add a point person for the venue, check-in, vendors and programme. For the moments most likely to change, agree on the backup and who decides when to use it. Make those names and numbers easy to find from a phone.",
        ],
      },
      {
        heading: "Walk through the handoffs",
        paragraphs: [
          "Confirm who tells the caterer when speeches finish and who lets the crew know when the next room is ready. Share one version of the run sheet, and tell the team where updates will appear during the event.",
        ],
      },
    ],
    resource: { href: "/#event-journey", label: "See how an event runs" },
  },
];
