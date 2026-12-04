export const defaultContent = {
  introduction: "Spring Spree is NIT Warangal's cultural festival: a meeting place for creative expression, campus communities and shared experiences.",
  festivalDate: null, dateConfirmed: false, contactEmail: '', contactPhone: '',
  sponsors: [], shows: [], team: [], socials: [], announcements: [],
  faqs: [
    { question: 'Can I browse without signing in?', answer: 'Yes. Festival information, shows and sponsors are public. Student features require an eligible institutional Google account.' },
    { question: 'Who can register for student events?', answer: 'Students with a verified student.nitw.ac.in Google account and a complete student profile.' },
    { question: 'Does registration confirm attendance?', answer: 'No. A registration confirms a place in an event; it does not record attendance or participation.' },
    { question: 'How do team registrations work?', answer: 'The leader invites existing student accounts. Every member must accept before a team is confirmed. Pending invitations do not reserve capacity.' },
  ],
};
export const draftEvents = [
  { _id: 'draft-solo', slug: 'draft-solo', title: 'Solo performance — draft example', category: 'Performance', mode: 'individual', description: 'An example of the event information that will appear here. The official programme has not been announced.', rules: 'Rules will be published with the official programme.', eligibility: 'To be confirmed by organisers.', venue: 'To be announced', registrationOpen: false, published: false, archived: false, capacity: null, occupied: 0, fields: [], draft: true, featured: true },
  { _id: 'draft-team', slug: 'draft-team', title: 'Team showcase — draft example', category: 'Team arts', mode: 'team', description: 'A preview of team event discovery. This example is not open for registration.', rules: 'Team rules will be published with the official programme.', eligibility: 'To be confirmed by organisers.', venue: 'To be announced', minTeamSize: 2, maxTeamSize: 5, registrationOpen: false, published: false, archived: false, capacity: null, occupied: 0, fields: [], draft: true, featured: true },
];
