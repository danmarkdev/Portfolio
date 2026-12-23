module.exports = async (req, res) => {
  try {
    const response = await fetch("https://github.com/users/danmarkdev/contributions", {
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
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60");
    res.status(200).json({ total: { lastYear }, contributions });
  } catch (error) {
    res.status(502).json({ error: "Unable to load contributions" });
  }
};
