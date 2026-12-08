/* Sends one test enquiry email to everyone in NOTIFY_EMAIL.
   Usage:  npm run test-email                                   */
import { verifyMail, notifyEnquiry, mailEnabled } from '../mailer.js';

if (!(await verifyMail()) || !mailEnabled()) process.exit(1);
await notifyEnquiry({
  source: 'contact',
  name: 'Test Enquiry',
  phone: '9876543210',
  email: '',
  course: 'MEO Class 1 Preparation',
  centre: 'Mumbai',
  mode: 'Online',
  message: 'This is a test email from the HATC website. If you can read this, enquiry emails are working.',
});
console.log('✓ Test email sent. Check the inbox (and the spam folder).');
process.exit(0);
