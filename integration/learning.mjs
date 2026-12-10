const SKILLS_URL = 'https://nex.stei.site/api/partner/skills';
const SKILL_CODES = new Set(['INSTRUCTIONS', 'ENGAGEMENT', 'COUNTING', 'READING', 'WRITING', 'ROUTINE']);
const unavailable = { status: 'unavailable' };

export function createLearningService({ fetcher = fetch, nexKey = process.env.NEX_API_KEY } = {}) {
  let pending;

  async function loadSkills() {
    try {
      const response = await fetcher(SKILLS_URL, {
        headers: { Accept: 'application/json', 'X-API-Key': nexKey },
        signal: AbortSignal.timeout(3000),
        redirect: 'error',
      });
      if (!response.ok) return unavailable;
      const { skills } = await response.json();
      if (!Array.isArray(skills)) return unavailable;

      const catalog = skills.filter((skill) =>
        SKILL_CODES.has(skill?.code) && Number.isInteger(skill.maxLevel) && skill.maxLevel > 0);
      return catalog.length ? { status: 'available', skills: catalog.map(({ code, maxLevel }) => ({ code, maxLevel })) }
        : unavailable;
    } catch {
      return unavailable;
    }
  }

  return function getLearningSkills() {
    if (!nexKey?.trim()) return Promise.resolve(unavailable);
    pending ??= loadSkills().finally(() => { pending = undefined; });
    return pending;
  };
}
