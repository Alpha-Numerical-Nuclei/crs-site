import { handleForm } from '../_shared/mail.js';

// POST /api/callback — "Request a call back" form (plain HTML post).
export const onRequestPost = (context) =>
  handleForm(context, {
    required: ['name', 'phone'],
    fallbackPath: '/contact/request-a-call-back/',
    subject: (f) => `Call-back request: ${f.name}${f.course ? ` (${f.course})` : ''}`,
    lines: [['Name', 'name'], ['Phone', 'phone'], ['Course', 'course'], ['Best time to call', 'time']],
  });
