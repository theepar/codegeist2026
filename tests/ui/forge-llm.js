export async function chat({ messages }) {
  const question = messages.at(-1).content;
  if (question.includes('fail') && !window.sharedFailedOnce) {
    window.sharedFailedOnce = true;
    throw new Error('RATE_LIMIT_EXCEEDED');
  }
  const reply = 'Shared answer to: ' + question;
  const actions = [{ type: 'open', key: 'PAY-112', label: 'Open PAY-112' }];
  return { choices: [{ message: { content: JSON.stringify({ reply, actions }) } }] };
}
