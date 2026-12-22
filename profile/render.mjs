import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { collect } from './data.mjs';
import { circuit, milestones } from './circuit.mjs';

const root = new URL('../', import.meta.url);
const github = 'https://github.com/NFTthat';
const tas = 'https://github.com/Greenpill9ja/tas-website';
const number = new Intl.NumberFormat('en');
const mdText = (text) => String(text).replace(/[\\`*_{}\[\]<>|]/g, '\\$&').replace(/[\r\n]+/g, ' ');
const link = (label, url) => `[${mdText(label)}](<${url}>)`;
const humanDate = (date) => new Date(date).toLocaleDateString('en-GB', { year:'numeric', month:'short', day:'numeric', timeZone:'UTC' });

export function render(template, data) {
  const stops = milestones.map(({ pull, label }) => {
    const url = `${tas}/pull/${pull}`;
    const record = data.merged.find(pr => pr.url.toLowerCase() === url.toLowerCase());
    if (!record) throw new Error(`The curated milestone #${pull} is absent from the public merge records`);
    return `- ${link(label, record.url)} · ${humanDate(record.merged)}`;
  });
  const recent = data.merged.slice(0, 5).map(pr => `- ${link(pr.title, pr.url)} · ${pr.repository} · ${humanDate(pr.merged)}`);
  const totalBytes = data.languages.bytes.reduce((sum, [, value]) => sum + value, 0);
  const languageHead = data.languages.bytes.slice(0, 5);
  const other = totalBytes - languageHead.reduce((sum, [, value]) => sum + value, 0);
  const languageNames = [...languageHead, ...(other > 0 ? [['Other', other]] : [])]
    .map(([language, bytes]) => `${mdText(language)} ${(bytes / totalBytes * 100).toFixed(1)}%`);
  const info = [
    `[${number.format(data.publicRepos)} public repositories, including forks](${github}?tab=repositories) · **${number.format(data.starsReceived)} stars received** across owned, non-fork public repositories.`,
    data.stars.length ? '**Repositories with stars**\n\n' + data.stars.map(repo => `- ${link(repo.name, repo.url)} · ${number.format(repo.count)} stars`).join('\n') : '',
    '**Recently updated original repositories**\n\n' + data.recentRepos.map(repo => `- ${link(repo.name, repo.url)} · ${humanDate(repo.updated)}`).join('\n'),
    '**Contribution history**\n\n' + data.years.toReversed()
      .map(({year, contributions}) => link(`${year}: ${number.format(contributions)}`, `${github}?tab=overview&from=${year}-01-01&to=${year}-12-31`))
      .join(' · ') + '\n\nCounts match the contribution calendar visible on my public profile, which can include anonymized contributions.',
    '**Language mix**\n\n' + (totalBytes ? languageNames.join(' · ') + `\n\nShare of bytes reported by GitHub across the ${data.languages.sample} most recently pushed original, non-archived public repositories sampled, excluding this profile repo.` : 'GitHub reported no classified source bytes in the selected public repositories.'),
    `<sub>Public data checked ${mdText(humanDate(data.retrieved))} UTC.</sub>`,
  ].filter(Boolean);
  return template.replace(/{{(MILESTONES|MERGES|ACTIVITY)}}/g, (_, key) => ({
    MILESTONES: stops.join('\n'), MERGES: recent.join('\n') || 'GitHub reported no merged public pull requests.', ACTIVITY: info.join('\n\n'),
  })[key]);
}

const data = await collect();
const template = await readFile(new URL('profile/README.template.md', root), 'utf8');
const readme = render(template, data);
const target = new URL('visuals/profile/', root);
await mkdir(target, { recursive: true });
await Promise.all([
  writeFile(new URL('README.md', root), readme),
  writeFile(new URL('tech-and-sun-circuit.svg', target), circuit()),
  writeFile(new URL('tech-and-sun-circuit-static.svg', target), circuit(true)),
]);
console.log(`Rendered ${data.merged.length} public merges, ${data.publicRepos} public repositories, ${data.years.length} years and ${data.languages.sample} language samples.`);
