import { handleForm } from '../_shared/mail.js';

// POST /api/enquiry — homepage form (JSON) and /contact/ form (plain HTML post).
export const onRequestPost = (context) =>
  handleForm(context, {
    required: ['name', 'phone'],
    fallbackPath: '/contact/',
    subject: (f) => `Website enquiry: ${f.course || 'general'} (${f.name})`,
    lines: [
      ['Name', 'name'], ['Company', 'company'], ['Phone', 'phone'], ['Email', 'email'],
      ['Course', 'course'], ['Experience', 'experience'], ['Delegates', 'delegates'],
      ['Message', 'message'], ['Sent from', 'page'],
    ],
  });
