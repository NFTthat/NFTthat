const USER = 'NFTthat';
const API = 'https://api.github.com';
const DAY = 86_400_000;
const dateOnly = (date) => date.toISOString().slice(0, 10);

async function get(url, { json = true } = {}) {
  const headers = json ? {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(process.env.GITHUB_TOKEN && { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN }),
  } : { Accept: 'text/html' };
  let failure;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url, { headers, signal: AbortSignal.timeout(22_000) });
      if (!response.ok) {
        const error = new Error(`GitHub returned ${response.status} for ${new URL(url).pathname}`);
        if (response.status < 500 && response.status !== 429) error.permanent = true;
        throw error;
      }
      const result = await (json ? response.json() : response.text());
      if (result.incomplete_results) throw new Error('GitHub returned incomplete search results');
      return result;
    } catch (error) {
      if (error.permanent) throw error;
      failure = error;
      if (attempt < 2) await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 950));
    }
  }
  throw failure;
}

async function repositories() {
  const results = [];
  for (let page = 1; ; page++) {
    const repos = await get(`${API}/users/${USER}/repos?type=owner&sort=pushed&per_page=100&page=${page}`);
    if (!Array.isArray(repos)) throw new Error('Invalid repository response');
    results.push(...repos.filter(repo => repo.private === false && repo.owner.login.toLowerCase() === USER.toLowerCase()));
    if (repos.length < 100) return results;
  }
}

async function merges() {
  const query = encodeURIComponent(`author:${USER} is:pr is:public is:merged`);
  const results = [];
  for (let page = 1; page <= 10; page++) {
    const data = await get(`${API}/search/issues?q=${query}&per_page=100&page=${page}`);
    if (data.total_count > 1000) throw new Error('PR search exceeded GitHub’s result limit');
    for (const pr of data.items) {
      const url = new URL(pr.html_url);
      const repository = url.pathname.match(/^\/([\w.-]+\/[\w.-]+)\/pull\/\d+$/)?.[1];
      if (!repository || url.origin !== 'https://github.com' || !pr.pull_request?.merged_at) {
        throw new Error('Missing canonical URL or merge date in public PR results');
      }
      results.push({ title: pr.title, repository, url: pr.html_url, merged: pr.pull_request.merged_at });
    }
    if (data.items.length < 100 || results.length >= data.total_count) return results.sort((a, b) => b.merged.localeCompare(a.merged));
  }
  throw new Error('Could not read all public merges');
}

export function parseCalendar(html, start, end) {
  // GitHub attaches a tooltip with the actual daily count to each calendar cell.
  const counts = new Map(Array.from(html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+)\s+contributions?\s+on\b/gi),
    ([, id, n]) => [id, n.toLowerCase() === 'no' ? 0 : Number(n.replaceAll(',', ''))]));
  const days = new Map();
  for (const [td] of html.matchAll(/<td\b[^>]*\bdata-date="[^"]+"[^>]*>/gi)) {
    const date = td.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
    const id = td.match(/\bid="([^"]+)"/)?.[1];
    if (date && date >= start && date <= end && counts.has(id)) days.set(date, counts.get(id));
  }
  const expected = Math.round((Date.parse(end) - Date.parse(start)) / DAY) + 1;
  if (days.size !== expected) throw new Error(`Public calendar incomplete for ${start} to ${end}: ${days.size}/${expected} cells`);
  return [...days].sort(([a], [b]) => a.localeCompare(b));
}

async function calendar(year, firstDate, now) {
  const start = [`${year}-01-01`, firstDate].sort().at(-1);
  const end = year === now.getUTCFullYear() ? dateOnly(now) : `${year}-12-31`;
  const html = await get(`https://github.com/users/${USER}/contributions?from=${start}&to=${end}`, { json: false });
  const days = parseCalendar(html, start, end);
  return { year, contributions: days.reduce((sum, [, count]) => sum + count, 0) };
}

async function languageMix(originals) {
  const sample = originals.filter(repo => repo.name.toLowerCase() !== USER.toLowerCase() && !repo.archived)
    .sort((a, b) => b.pushed_at.localeCompare(a.pushed_at)).slice(0, 16);
  const totals = new Map();
  for (let i = 0; i < sample.length; i += 4) {
    const breakdowns = await Promise.all(sample.slice(i, i + 4)
      .map(repo => get(`${API}/repos/${repo.full_name}/languages`)));
    for (const breakdown of breakdowns) for (const [language, bytes] of Object.entries(breakdown)) {
      if (!Number.isSafeInteger(bytes) || bytes < 0) throw new Error('Invalid language byte count');
      totals.set(language, (totals.get(language) || 0) + bytes);
    }
  }
  return { sample: sample.length, bytes: [...totals].sort((a, b) => b[1] - a[1]) };
}

export async function collect(now = new Date()) {
  const [user, repos, merged] = await Promise.all([
    get(`${API}/users/${USER}`), repositories(), merges(),
  ]);
  if (user.login !== USER || !repos.length || !user.created_at) throw new Error('Profile data is incomplete');
  const originals = repos.filter(repo => !repo.fork);
  const firstDate = user.created_at.slice(0, 10);
  const first = Number(firstDate.slice(0, 4));
  const [years, languages] = await Promise.all([
    Promise.all(Array.from({ length: now.getUTCFullYear() - first + 1 }, (_, index) => calendar(first + index, firstDate, now))),
    languageMix(originals),
  ]);
  return {
    retrieved: dateOnly(now), publicRepos: repos.length, starsReceived: originals.reduce((total, repo) => total + repo.stargazers_count, 0),
    stars: originals.filter(repo => repo.stargazers_count > 0).sort((a, b) => b.stargazers_count - a.stargazers_count).slice(0, 4)
      .map(repo => ({ name: repo.name, url: repo.html_url, count: repo.stargazers_count })),
    recentRepos: originals.filter(repo => repo.name.toLowerCase() !== USER.toLowerCase() && !repo.archived)
      .sort((a, b) => b.pushed_at.localeCompare(a.pushed_at)).slice(0, 5)
      .map(repo => ({ name: repo.name, url: repo.html_url, updated: repo.pushed_at.slice(0, 10) })),
    merged, years, languages,
  };
}
