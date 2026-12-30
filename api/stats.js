import { allUsers, countryOf } from './_store.js';

export default async function handler(req, res) {
  try {
    const users = await allUsers();
    const mentors = users.filter(u => u.role === 'mentor' && u.approved === true);
    const teams = users.filter(u => u.role === 'team');
    // countries: how many approved mentors each one has, no names
    const countries = {};
    for (const m of mentors) { const c = countryOf(m); countries[c] = (countries[c] || 0) + 1; }
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    return res.status(200).json({
      mentors: mentors.length, teams: teams.length, countries,
      fll: teams.filter(t => (t.program || 'FLL Challenge') === 'FLL Challenge').length,
      ftc: teams.filter(t => t.program === 'FTC').length,
    });
  } catch (e) {
    console.error(e);
    return res.status(200).json({ mentors: 0, teams: 0, fll: 0, ftc: 0, countries: {} });
  }
}
