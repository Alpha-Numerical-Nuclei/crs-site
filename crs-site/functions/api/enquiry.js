import { handleForm } from '../_shared/mail.js';

// POST /api/enquiry: booking / course enquiry form (src/components/BookingForm.astro),
// sent as JSON by its script or as a plain HTML post without JavaScript.
export const onRequestPost = (context) =>
  handleForm(context, {
    required: ['name', 'phone'],
    fallbackPath: '/contact/',
    subject: (f) => `Website enquiry: ${f.course || 'general'} (${f.name})`,
    lines: [
      ['Name', 'name'], ['Company', 'company'], ['Phone', 'phone'], ['Email', 'email'], ['Best time to call', 'time'],
      ['Course', 'course'], ['Experience', 'level'], ['Experience', 'experience'], ['Number of people', 'delegates'],
      ['Venue', 'venue'], ['Site postcode', 'postcode'], ['Preferred start date', 'date'],
      ['Message', 'message'], ['Sent from', 'page'],
    ],
  });
