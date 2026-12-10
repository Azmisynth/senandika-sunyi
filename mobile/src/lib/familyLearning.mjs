export const NEX_SOURCE = 'https://nex.stei.site/api/docs';

const destinations = {
  arts: ['ubud', 'kotagede', 'tenganan'],
  history: ['museum kaa', 'museum konferensi asia afrika', 'pulau penyengat', 'gunung padang'],
  traditions: ['wae rebo', 'kampung naga', 'penglipuran', 'baduy', 'trunyan'],
};

const skillNames = {
  INSTRUCTIONS: 'Following instructions',
  ENGAGEMENT: 'Staying engaged',
  COUNTING: 'Counting',
  READING: 'Reading',
  WRITING: 'Writing',
  ROUTINE: 'Building a routine',
};

function activityIdeas({ title, review, etiquette }) {
  return {
    arts: [
      ['INSTRUCTIONS', 'Try one guided step', `At ${title}, ask the host for one step you can try together. Have your child repeat the instruction before trying it.`, etiquette],
      ['ENGAGEMENT', 'Spot a detail in the craft', 'Read a line from the editorial review together. During the visit, invite your child to look for a detail connected to it and explain what caught their eye.', review],
      ['COUNTING', 'Count a repeated pattern', 'From the visitor area, choose a visible pattern on a craft or performance. Count how often a colour, shape, or movement repeats, then compare your totals.'],
    ],
    history: [
      ['READING', 'Read one piece of local history', `At ${title}, read one accessible sign or label together. Ask your child to tell you who or what it describes. Compare it with the editorial note.`, review],
      ['WRITING', 'Write a short exhibit label', 'Pick one detail you both noticed. In an area where writing is permitted, help your child write a one-sentence label for it in their own words.', etiquette],
      ['COUNTING', 'Put dates in order', 'If a display shows dates or years, choose up to three. Ask your child to arrange them from earliest to latest and count the years between two of them.'],
    ],
    traditions: [
      ['ROUTINE', 'Practise an arrival routine', `Before entering ${title}, agree on three steps together: pause at the entrance, listen to the host, and follow the route they indicate.`, etiquette],
      ['INSTRUCTIONS', 'Follow a host’s direction', 'Listen for one direction from your host, such as where visitors may stand. Ask your child to repeat it and follow it with you.'],
      ['ENGAGEMENT', 'Notice one detail together', 'Use the editorial note to choose a detail your child can look for from an area open to visitors. Afterwards, invite them to tell you what they noticed.', review],
    ],
  };
}

function normalise(value) {
  return (value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function getLearningTheme({ title, slug }) {
  const name = ` ${normalise(title)} ${normalise(slug)} `;
  return Object.keys(destinations).find((theme) =>
    destinations[theme].some((place) => name.includes(` ${place} `)));
}

export function buildLearningCards(destination, theme, skills) {
  const levels = new Map(skills.map(({ code, maxLevel }) => [code, maxLevel]));
  const ideas = activityIdeas(destination)[theme];
  if (!ideas || !ideas.every(([code]) => Number.isInteger(levels.get(code)) && levels.get(code) > 0)) {
    return [];
  }
  return ideas.map(([code, title, body, note]) => ({
    code,
    focus: skillNames[code],
    title,
    body,
    note,
    maxLevel: levels.get(code),
  }));
}
