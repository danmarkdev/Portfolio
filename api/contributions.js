const USER = "danmarkdev";
const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

const fromApi = async token => {
  const query = `query($login: String!) {
    user(login: $login) {
      contributionsCollection {
        totalCommitContributions
        totalIssueContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        commitContributionsByRepository(maxRepositories: 100) { repository { nameWithOwner url isPrivate } }
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount contributionLevel } }
        }
      }
    }
  }`;
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "User-Agent": USER, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: USER } })
  });
  if (!response.ok) throw new Error(response.status);
  const { data } = await response.json();
  const collection = data.user.contributionsCollection;
  const calendar = collection.contributionCalendar;
  const orgs = await fetch(`https://api.github.com/users/${USER}/orgs`, { headers: { "User-Agent": USER } })
    .then(r => r.ok ? r.json() : [])
    .catch(() => []);
  return {
    overview: {
      commits: collection.totalCommitContributions,
      issues: collection.totalIssueContributions,
      pulls: collection.totalPullRequestContributions,
      reviews: collection.totalPullRequestReviewContributions,
      repos: collection.commitContributionsByRepository
        .map(item => item.repository)
        .filter(repo => !repo.isPrivate)
        .map(repo => ({ name: repo.nameWithOwner, url: repo.url })),
      orgs: orgs.map(org => ({ name: org.login, avatar: org.avatar_url }))
    },
    source: "token",
    total: { lastYear: calendar.totalContributions },
    contributions: calendar.weeks.flatMap(week => week.contributionDays).map(day => ({
      date: day.date,
      count: day.contributionCount,
      level: LEVELS[day.contributionLevel]
    }))
  };
};

const fromPage = async () => {
  const response = await fetch(`https://github.com/users/${USER}/contributions`, {
    headers: { "x-requested-with": "XMLHttpRequest", "accept-language": "en-US" }
  });
  if (!response.ok) throw new Error(response.status);
  const html = await response.text();

  const counts = {};
  for (const [, id, text] of html.matchAll(/<tool-tip[^>]*\sfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    counts[id] = parseInt(text.replace(/,/g, ""), 10) || 0;
  }

  const contributions = [...html.matchAll(/<td[^>]*data-date="[^"]+"[^>]*>/g)]
    .map(([cell]) => ({
      date: cell.match(/data-date="([^"]+)"/)[1],
      count: counts[cell.match(/\sid="([^"]+)"/)[1]] || 0,
      level: Number(cell.match(/data-level="(\d)"/)[1])
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (!contributions.length) throw new Error("No data");

  const lastYear = contributions.reduce((sum, day) => sum + day.count, 0);
  return { source: "public", total: { lastYear }, contributions };
};

module.exports = async (req, res) => {
  try {
    const token = process.env.GITHUB_TOKEN;
    const result = token ? await fromApi(token).catch(fromPage) : await fromPage();
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60");
    res.status(200).json(result);
  } catch (error) {
    res.status(502).json({ error: "Unable to load contributions" });
  }
};
