export const site = {
  name: "TRIP BAZAR BD",
  tagline: "Your Trusted Travel Partner",
  headline: "Your Journey Starts with a Conversation.",
  description:
    "Flights, Indian and Saudi train tickets, visa assistance, hotels and travel packages — with personal guidance from TRIP BAZAR BD.",
  phoneDisplay: "+880 1600-215951",
  phone: "+8801600215951",
  whatsapp: "8801600215951",
  secondaryPhoneDisplay: "+880 1872-607102",
  secondaryPhone: "+8801872607102",
  address: "10/81/3, Al Amin Road, Konapara, Demra, Dhaka-1362, Bangladesh.",
  coordinates: { lat: 23.7196, lng: 90.48 },
  facebook: "https://facebook.com/tripbazarbd",
  youtube: "https://youtube.com/@Tripbazarbd",
} as const;

export type ServiceId =
  | "air"
  | "indian-train"
  | "haramain"
  | "medical-visa"
  | "global-visa"
  | "hotels";

export type Service = {
  id: ServiceId;
  slug: string;
  shortName: string;
  title: string;
  eyebrow: string;
  description: string;
  intro: string;
  icon: "plane" | "train" | "rail" | "medical" | "globe" | "hotel";
  bullets: string[];
  audience: string;
  notice: string;
  cta: string;
  faqs: { question: string; answer: string }[];
};

export const services: Service[] = [
  {
    id: "air",
    slug: "/air-tickets",
    shortName: "Air tickets",
    title: "Domestic & International Air Tickets",
    eyebrow: "Flight assistance",
    description:
      "Tell us where and when you want to travel. Our team can review your request and guide you through the available fare options.",
    intro:
      "Share your route, dates and passenger details. The team will manually check current options and reply with a quotation and the applicable fare conditions.",
    icon: "plane",
    bullets: [
      "Domestic and international journey inquiries",
      "One-way and return travel requests",
      "Baggage, cabin-class and fare preferences",
      "Flexible dates and worker or student fare inquiries",
    ],
    audience:
      "Useful for families, students, expatriate workers and travellers who want help comparing suitable routes and fare conditions.",
    notice:
      "Airline fares and seat availability change. Nothing is reserved or confirmed by sending this inquiry.",
    cta: "Check Flight Availability on WhatsApp",
    faqs: [
      {
        question: "Can I request a one-way ticket?",
        answer: "Yes. Choose One-way in the form. Return-date fields are only shown for a round-trip request.",
      },
      {
        question: "Will the website show the final ticket price?",
        answer: "No. The team checks the current fare and its baggage, refund and change conditions before sending a quotation.",
      },
      {
        question: "Can I ask about extra baggage or worker fares?",
        answer: "Yes. Choose the relevant preference in the form. The team will check whether the requested fare type is available for your route.",
      },
    ],
  },
  {
    id: "indian-train",
    slug: "/indian-train-tickets",
    shortName: "Indian train tickets",
    title: "Indian Train Ticket Assistance",
    eyebrow: "Indian railway / IRCTC",
    description:
      "Share your station, journey date and class preference to start an Indian railway ticket inquiry.",
    intro:
      "Station names, train schedules, quota eligibility and seat availability need to be checked for the requested journey. A completed form is not a confirmed railway ticket.",
    icon: "train",
    bullets: [
      "Origin and destination station details",
      "Journey date and passenger count",
      "Coach class and quota preferences",
      "Train and berth preferences, when relevant",
    ],
    audience:
      "For Bangladesh-based travellers, medical visitors, families and pilgrims planning journeys within India.",
    notice:
      "Station names and codes, railway processes, coach classes and quotas must be verified for the requested date. Quota availability is not guaranteed.",
    cta: "Check Indian Train Availability on WhatsApp",
    faqs: [
      {
        question: "Do I need to know the station code?",
        answer: "No. Enter the station name. Add a station code only when you already know it.",
      },
      {
        question: "Can I choose a quota?",
        answer: "You can state a preference or ask the team for advice. Actual eligibility and availability must be checked for the journey.",
      },
      {
        question: "Does this form reserve a seat?",
        answer: "No. The team will review the inquiry and explain the next steps after checking the relevant railway process.",
      },
    ],
  },
  {
    id: "haramain",
    slug: "/saudi-haramain",
    shortName: "Saudi Haramain train",
    title: "Saudi Haramain High-Speed Railway",
    eyebrow: "Makkah · Madinah · Jeddah",
    description:
      "Planning travel between Makkah, Madinah and Jeddah? Share your preferred stations, dates and passenger details.",
    intro:
      "Choose the departure and arrival stations as you understand them, then tell us your travel date and passenger requirements. The team will check current options and applicable conditions.",
    icon: "rail",
    bullets: [
      "One-way and return journey inquiries",
      "Makkah, Madinah and Jeddah station requests",
      "Economy or Business class preference",
      "Family passenger counts and assistance requests",
    ],
    audience:
      "Especially useful for Umrah travellers, families, pilgrims and visitors coordinating rail travel with flights or accommodation.",
    notice:
      "Please distinguish Jeddah city station from the airport station. Confirm the exact station name and current service rules before travel.",
    cta: "Check Haramain Train Availability on WhatsApp",
    faqs: [
      {
        question: "Can I request travel from Jeddah airport?",
        answer: "Yes. State the airport station clearly in the form. The team should confirm the exact current station and service before quoting.",
      },
      {
        question: "Can I include children and infants?",
        answer: "Yes. Enter the passenger counts so the team can check the applicable operator rules for your travel date.",
      },
      {
        question: "Are luggage limits shown here?",
        answer: "No fixed luggage limits are published in this inquiry form. Current baggage conditions should be checked against the operator's rules.",
      },
    ],
  },
  {
    id: "medical-visa",
    slug: "/indian-medical-visa",
    shortName: "Indian medical visa",
    title: "Indian Medical Visa Assistance",
    eyebrow: "Medical travel support",
    description:
      "Get guidance on the initial travel steps for treatment in India, including hospital invitation coordination and related travel support.",
    intro:
      "Tell us the hospital, invitation-letter status and approximate travel timeframe. Do not enter a diagnosis or share medical reports, prescriptions or identity documents through this website.",
    icon: "medical",
    bullets: [
      "Hospital invitation coordination guidance",
      "Visa and IVAC process guidance",
      "Attendant and travel-timeframe inquiry",
      "Related train, flight or hospital-area hotel assistance",
    ],
    audience:
      "For patients and family members arranging travel for medical treatment in India. Hospital and authority requirements vary by case.",
    notice:
      "Do not share diagnoses, medical records, passport numbers or document scans here. Visa decisions are made by the relevant authority; approval cannot be guaranteed.",
    cta: "Get Indian Medical Visa Assistance",
    faqs: [
      {
        question: "Should I upload medical reports or prescriptions?",
        answer: "No. This website does not accept medical or identity document uploads. A representative can explain an appropriate next step if documents are needed later.",
      },
      {
        question: "Can you help if I do not have a hospital invitation letter?",
        answer: "Choose the option saying you need assistance. The team can explain what support may be possible for the hospital you name.",
      },
      {
        question: "Can you guarantee a medical visa?",
        answer: "No. The relevant embassy, consulate or authority makes the final decision. No visa approval can be guaranteed.",
      },
    ],
  },
  {
    id: "global-visa",
    slug: "/visa-assistance",
    shortName: "Global visa assistance",
    title: "Global Visa Assistance",
    eyebrow: "Visa guidance",
    description:
      "Start a conversation about your destination, travel purpose and approximate travel month. We will guide you on the next inquiry steps.",
    intro:
      "Visa requirements depend on nationality, destination, travel purpose and current official rules. Share only basic information so the team can understand your request.",
    icon: "globe",
    bullets: [
      "Tourist, visit, business and other visa inquiries",
      "Destination and applicant profile overview",
      "Approximate travel month and applicant count",
      "Guidance on checklists and next steps, where supported",
    ],
    audience:
      "For first-time and repeat travellers who want help understanding the process before preparing an application.",
    notice:
      "The currently supported country and visa-category list must be confirmed by the agency. The relevant authority makes the final decision; approval cannot be guaranteed.",
    cta: "Enquire About Visa Assistance on WhatsApp",
    faqs: [
      {
        question: "Can I ask about a country not listed on this website?",
        answer: "Yes. Enter the destination and the team can tell you whether the agency currently supports that inquiry.",
      },
      {
        question: "Does TRIP BAZAR BD guarantee visa approval?",
        answer: "No. Visa assistance is not a guarantee. Final decisions are made by the relevant embassy, consulate or government authority.",
      },
      {
        question: "Should I enter passport or bank details?",
        answer: "No. Do not enter passport numbers, NID numbers, bank details or document information in this form.",
      },
    ],
  },
  {
    id: "hotels",
    slug: "/hotels-tours",
    shortName: "Hotels & tours",
    title: "Hotels & Tour Packages",
    eyebrow: "Stay and travel planning",
    description:
      "Tell us your destination, dates, room and family requirements so the team can prepare a suitable hotel or package inquiry.",
    intro:
      "Use the form for hotel-only requests, tour packages, Umrah accommodation or package inquiries. The final quotation will identify what is included and excluded.",
    icon: "hotel",
    bullets: [
      "Hotel-only and accommodation inquiries",
      "Tour and land-package requests, where offered",
      "Makkah, Madinah and hospital-area stay requests",
      "Family room, child-age and hotel-category preferences",
    ],
    audience:
      "For families, Umrah travellers, medical visitors and holiday planners who want help coordinating a stay or travel package.",
    notice:
      "Hotel distance, facilities, availability and package inclusions must be checked before a quotation. A request does not reserve a room.",
    cta: "Get a Hotel or Tour Quotation on WhatsApp",
    faqs: [
      {
        question: "Can I ask for accommodation near a hospital or Haram?",
        answer: "Yes. State the area or location preference. The team should verify the actual property location and distance before quoting.",
      },
      {
        question: "What is the difference between a land package and a full package?",
        answer: "A land package covers the ground services stated in its quotation. A full package should only be described as including flights when the quotation explicitly confirms them.",
      },
      {
        question: "Are hotel prices fixed on this website?",
        answer: "No. The agency checks current availability and supplier prices for the dates and room requirements you provide.",
      },
    ],
  },
];

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/#services", label: "Services" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export const homeFaqs = [
  {
    question: "Does submitting the form confirm a ticket or hotel booking?",
    answer:
      "No. The form prepares an inquiry message. You must review it, open WhatsApp and press Send. The team then checks current supplier availability and replies.",
  },
  {
    question: "Do I need to create an account?",
    answer: "No account or login is required to make an initial inquiry.",
  },
  {
    question: "Can I upload my passport, NID or medical documents?",
    answer:
      "No. The website does not request sensitive identity or medical documents. Please do not add those details to the notes field.",
  },
  {
    question: "How will I receive a quotation?",
    answer:
      "After you send your inquiry in WhatsApp, a representative can clarify details, manually check the relevant supplier or process, and reply with next steps or a quotation.",
  },
];

export const footerLinks = [
  { href: "/air-tickets", label: "Air tickets" },
  { href: "/indian-train-tickets", label: "Indian train tickets" },
  { href: "/saudi-haramain", label: "Haramain train" },
  { href: "/indian-medical-visa", label: "Indian medical visa" },
  { href: "/visa-assistance", label: "Global visa assistance" },
  { href: "/hotels-tours", label: "Hotels & tours" },
];
