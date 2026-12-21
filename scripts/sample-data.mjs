export const DEMO_LABEL = 'nexus-demo';

export const samples = [
  {
    summary: 'Invoices calculate tax for EU customers',
    priority: 'High',
    owner: 0,
    criteria: [
      'Each invoice line shows the tax rate of the customer country',
      'A valid VAT number sets the tax to zero for business customers',
      'Totals match the tax ledger to the cent',
    ],
    tasks: [
      {
        summary: 'Add country tax rates to invoice lines',
        description: 'Read the rate from the tax table by billing country and show it on every invoice line.',
        status: 'Done',
        comments: ['Rates for all 27 EU countries are loaded and checked against the official table.'],
      },
      {
        summary: 'Validate VAT numbers for business customers',
        description: 'Call the VAT validation service at checkout. A valid number sets the tax to zero.',
        status: 'Done',
        comments: [],
      },
    ],
    evidence: [
      { criterion: 0, task: 0, note: 'Created 27 test invoices, one per EU country. Every line showed the rate from the official table.' },
      { criterion: 1, task: 1, note: 'Used five valid and five invalid VAT numbers. Tax was zero only for the five valid ones.' },
      { criterion: 2, task: 0, note: 'Compared 40 invoice totals with the tax ledger export. All 40 matched to the cent.' },
    ],
    decision: { kind: 'verified', reason: 'Reviewed the 27 country invoices and the ledger comparison. All three outcomes are met.' },
  },
  {
    summary: 'Customers can download past invoices as PDF',
    priority: 'Medium',
    owner: 1,
    criteria: [
      'The billing page lists every invoice from the last 24 months',
      'Each PDF opens in Acrobat and in the browser',
    ],
    tasks: [
      {
        summary: 'Build the invoice history list with PDF links',
        description: 'List invoices from the last 24 months with a download link for each PDF.',
        status: 'Done',
        comments: ['Pagination added for accounts with more than 50 invoices.'],
      },
    ],
    evidence: [
      { criterion: 0, task: 0, note: 'Opened an account with 31 invoices over 24 months. All 31 were listed in date order.' },
      { criterion: 1, task: 0, note: 'Downloaded six PDFs. All opened in Acrobat, Chrome and Safari with the correct totals.' },
    ],
    decision: { kind: 'verified', reason: 'History and downloads work for a long running account and a new one.' },
  },
  {
    summary: 'Payment receipts arrive by email',
    priority: 'Medium',
    owner: 0,
    criteria: [
      'A receipt arrives within 60 seconds of a successful payment',
      'The receipt shows the amount, tax and last four card digits',
    ],
    tasks: [
      {
        summary: 'Send the receipt email after payment capture',
        description: 'Trigger the receipt template from the payment captured event.',
        status: 'Done',
        comments: [],
      },
    ],
    evidence: [
      { criterion: 0, task: 0, note: 'Measured 40 payments in staging. The slowest receipt arrived after 38 seconds.' },
      { criterion: 1, task: 0, note: 'Checked ten receipts. Each one showed the amount, the tax and the last four digits.' },
    ],
    decision: { kind: 'verified', reason: 'Timing and content were measured on real staging payments.' },
  },
  {
    summary: 'Card payments use 3-D Secure in the EEA',
    priority: 'Highest',
    owner: 0,
    criteria: [
      'A 3-D Secure challenge appears for cards issued in the EEA',
      'A failed challenge returns the customer to checkout with the cart intact',
      'Issuer timeouts retry once and then show a clear message',
    ],
    tasks: [
      {
        summary: 'Add the 3-D Secure step to checkout',
        description: 'Show the issuer challenge for EEA cards and return to checkout when it fails.',
        status: 'Done',
        comments: ['Tested with sandbox cards from six EEA issuers.'],
      },
      {
        summary: 'Handle issuer timeouts and retries',
        description: 'Retry once after 30 seconds, then show the inline error.',
        status: 'Done',
        comments: [],
      },
    ],
    evidence: [
      { criterion: 0, task: 0, note: 'Ran 12 sandbox cards from six EEA issuers. The challenge appeared for each one.' },
      { criterion: 1, task: 0, note: 'Cancelled the challenge on mobile and desktop. The cart and address were still there.' },
      { criterion: 2, task: 1, note: 'Simulated a 30 second issuer timeout. One retry ran, then the inline error appeared.' },
    ],
  },
  {
    summary: 'Plan upgrades charge the prorated difference',
    priority: 'High',
    owner: 1,
    criteria: [
      'An upgrade charges only the remaining days of the period',
      'The confirmation page shows the amount before the customer pays',
    ],
    tasks: [
      {
        summary: 'Calculate proration for plan upgrades',
        description: 'Charge the price difference for the days left in the billing period and preview it on the confirmation page.',
        status: 'Done',
        comments: [],
      },
    ],
    evidence: [
      { criterion: 0, task: 0, note: 'Upgraded on day 10 of 30. The charge was two thirds of the price difference, as expected.' },
      { criterion: 1, task: 0, note: 'Upgraded four accounts. The preview matched the final charge every time.' },
    ],
  },
  {
    summary: 'Billing emails stay readable in dark mode',
    priority: 'Low',
    owner: null,
    criteria: [
      'Text contrast is at least 4.5 to 1 in dark mode',
      'The logo is visible on a dark background',
    ],
    tasks: [
      {
        summary: 'Add dark mode styles to billing emails',
        description: 'Add dark mode colors to the receipt and invoice templates.',
        status: 'Done',
        comments: ['Only checked in Gmail on Android so far.'],
      },
    ],
    evidence: [
      { criterion: 0, task: 0, note: 'Done, looks good to me.' },
      { criterion: 1, task: 0, note: 'Styles were added to the templates and merged.' },
    ],
  },
  {
    summary: 'Declined payments explain what to do next',
    priority: 'High',
    owner: 1,
    criteria: [
      'Each decline reason maps to a plain message',
      'Messages are available in French and German',
    ],
    tasks: [
      {
        summary: 'Write messages for card decline reasons',
        description: 'Map the nine most common decline codes to plain messages in English, French and German.',
        status: 'Done',
        comments: [],
      },
    ],
    evidence: [
      { criterion: 0, task: 0, note: 'Triggered nine decline codes in the sandbox. Each one showed its own message.' },
      { criterion: 1, task: 0, note: 'Switched the storefront to French and German and read all nine messages.' },
    ],
    decision: { kind: 'needs-follow-up', reason: 'The French message for insufficient funds is cut off on small phones. Fix it before sign-off.' },
  },
  {
    summary: 'Refunds return to the original payment method',
    priority: 'High',
    owner: 0,
    criteria: [
      'A card refund goes back to the same card',
      'The customer gets an email when the refund is sent',
    ],
    tasks: [
      {
        summary: 'Route refunds to the original payment method',
        description: 'Look up the original payment and refund to the same card or account.',
        status: 'Done',
        comments: [],
      },
    ],
    evidence: [
      { criterion: 0, task: 0, note: 'Refunded eight card payments. All eight returned to the card that paid.' },
      { criterion: 1, task: 0, note: 'Received the refund email for all eight refunds within two minutes.' },
    ],
    changeAfter: { task: 0, comment: 'Expired cards now refund to account credit instead. Please check this path again.' },
  },
  {
    summary: 'Saved cards can be removed by the customer',
    priority: 'Medium',
    owner: null,
    criteria: ['Removing a card deletes its token from the vault'],
    tasks: [
      {
        summary: 'Delete the vault token when a card is removed',
        description: 'Call the vault delete endpoint and remove the card from the account page.',
        status: 'Done',
        comments: [],
      },
    ],
    evidence: [
      { criterion: 0, task: 0, note: 'Removed five cards and searched the vault. None of the five tokens was found.' },
    ],
    decision: { kind: 'verified', reason: 'Tokens were gone from the vault after removal.' },
    changeAfter: { task: 0, comment: 'Token deletion now runs in a nightly job. A removed card can stay in the vault for up to a day.' },
  },
  {
    summary: 'Admins can export the monthly revenue report',
    priority: 'Medium',
    owner: 1,
    criteria: [
      'CSV totals match the dashboard',
      'The export covers any month from the last three years',
      'Only billing admins can export',
    ],
    tasks: [
      {
        summary: 'Export monthly revenue as CSV',
        description: 'Add an export button for billing admins with a month picker for the last three years.',
        status: 'Done',
        comments: [],
      },
    ],
    evidence: [
      { criterion: 0, task: 0, note: 'Exported three months. The CSV totals matched the dashboard for all three.' },
    ],
  },
  {
    summary: 'Payment reminders stop after a successful payment',
    priority: 'Low',
    owner: 0,
    criteria: [
      'No reminder is sent after the invoice is paid',
      'Reminders stop within one hour of payment',
    ],
    tasks: [
      {
        summary: 'Cancel queued reminders when an invoice is paid',
        description: 'Remove queued reminder emails when the invoice paid event arrives.',
        status: 'Done',
        comments: [],
      },
    ],
    evidence: [],
    decision: { kind: 'accepted-risk', reason: 'One late reminder per month is acceptable until the queue is replaced next quarter.' },
  },
  {
    summary: 'Support agents can issue partial refunds',
    priority: 'High',
    owner: 1,
    criteria: [
      'A refund cannot exceed the captured amount',
      'Each refund records the agent and a reason',
    ],
    tasks: [
      {
        summary: 'Build the partial refund endpoint',
        description: 'Accept an amount up to the captured total and return the refund status.',
        status: 'In Progress',
        comments: ['The amount limit works. The agent name is not stored yet.'],
      },
      {
        summary: 'Record refund audit entries',
        description: 'Store the agent and the reason for each refund.',
        status: 'To Do',
        comments: ['Moved to the next sprint because of the tax release.'],
      },
    ],
    evidence: [],
  },
  {
    summary: 'Trials convert to paid plans automatically',
    priority: 'Medium',
    owner: null,
    criteria: [
      'A trial with a saved card converts on its last day',
      'A trial without a card pauses instead of charging',
    ],
    tasks: [
      {
        summary: 'Convert trials on their last day',
        description: 'Run a daily job that converts trials with a saved card.',
        status: 'In Progress',
        comments: [],
      },
      {
        summary: 'Redesign the marketing home page',
        description: 'New hero image and customer logos for the home page.',
        status: 'Done',
        comments: [],
      },
    ],
    evidence: [],
  },
  {
    summary: 'Customers can pay by bank transfer',
    priority: 'Medium',
    owner: 0,
    criteria: [
      'The invoice shows the bank details and a reference',
      'A matching transfer marks the invoice as paid',
    ],
    tasks: [],
    evidence: [],
  },
  {
    summary: 'Checkout works with a keyboard only',
    priority: 'High',
    owner: null,
    criteria: [],
    tasks: [],
    evidence: [],
  },
];
