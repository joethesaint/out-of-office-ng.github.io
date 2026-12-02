export const TONE_LABELS = {
  1: 'Corporate Polished',
  2: 'Mildly Sarcastic',
  3: 'Unapologetic Lagos OOO',
  4: 'Total Disappearance ("Gone to Touch Grass")'
};

export const RETURN_OPTIONS = [
  'Next Monday',
  'When the Third Mainland Bridge opens',
  'End of the Month',
  'When my battery hits 100%',
  'Never (I belong to the beach now)'
];

export const EMERGENCY_OPTIONS = [
  'Talk to the ocean waves',
  'My manager (good luck)',
  'Send a pigeon to Tarkwa Bay',
  'Try Slack (I muted all notifications)',
  'Call nobody'
];

export function generateMessage(level, ret, emerg) {
  if (level === 1) {
    return `Subject: Out of Office: Lagos Retreat\n\nHi there,\n\nThanks for your email. I am currently out of office participating in the Out of Office Lagos disconnect event. I will return on ${ret}.\n\nFor urgent issues, please contact ${emerg}.\n\nBest regards,\n[Your Name]`;
  } else if (level === 2) {
    return `Subject: Out of Office (Attempting to disconnect)\n\nHello,\n\nI am away from my inbox attending Out of Office Lagos. Expected return: ${ret}.\n\nI will have limited access to email (meaning I am ignoring it). Urgent matters? Reach out to: ${emerg}.\n\nCheers,\n[Your Name]`;
  } else if (level === 3) {
    return `Subject: OOO: Currently touching grass in Lagos 🌴\n\nHey!\n\nI am officially Out of Office. No laptops, no Slack pings, no "quick syncs". Expected back: ${ret}.\n\nEmergency contact? ${emerg}.\nOtherwise, enjoy your week while I enjoy mine.\n\n-[Your Name]`;
  } else {
    return `Subject: AUTO-REPLY: Gone to touch grass 🌊🔥\n\nI am currently offline, unbothered, and attending Out of Office Lagos.\n\nWill I respond before ${ret}? Unlikely.\nWill I check Slack? Absolutely not.\nEmergency? ${emerg}.\n\nPeace & quiet,\n[Your Name]`;
  }
}
