<h1 align="center">Danmark Rosalejos - Portfolio</h1>

Personal portfolio of **Danmark Rosalejos** (Dan.Dev), a full-stack web and web application developer and AI systems developer from Bacoor, Cavite, Philippines.

**Live:** https://drosalejos.vercel.app

## Features

- [**Animated intro:**](https://drosalejos.vercel.app) a terminal-style boot screen and a chibi version of me typing on the laptop, surrounded by a tech orbit.
- [**GitHub activity:**](https://drosalejos.vercel.app/#github) my contribution graph, where you can hover or tap a day to see its contribution count.
- [**Selected works:**](https://drosalejos.vercel.app/#projects) a swipeable row of projects I've built, each with a detailed overview and live link when public.
- [**Tech stacks:**](https://drosalejos.vercel.app/#expertise) the languages, frameworks, databases, and tools I use.
- [**Journey:**](https://drosalejos.vercel.app/#education) education, awards, and community milestones.
- [**Certificates:**](https://drosalejos.vercel.app/#certificates) a learning archive from HackerRank, freeCodeCamp, Simplilearn, and more.
- [**Testimonials and feedback:**](https://drosalejos.vercel.app/#testimonials) words from people I've worked with, plus a live board where visitors can leave their own.
- [**Contact page:**](https://drosalejos.vercel.app/contact.html) send me a message straight from the site.
- [**AI assistant:**](https://drosalejos.vercel.app) a chat that answers visitors' questions about my projects, skills, and contact options, powered by Gemini.
- [**Request flood protection:**](https://danmarkdev.github.io/DDoS-Shield/) temporarily blocks IPs that send too many requests, with a live monitoring dashboard ([DDoS Shield](https://github.com/danmarkdev/DDoS-Shield)).

<h1 align="center">Built With</h1>

<div align="center">

<table>
  <tr>
    <th width="330">Purpose</th>
    <th width="416">Tools</th>
  </tr>
  <tr>
    <td align="center">Structure, style, and logic</td>
    <td align="center">HTML, CSS, JavaScript</td>
  </tr>
  <tr>
    <td align="center">3D visuals and animations</td>
    <td align="center">CSS 3D transforms, SVG, WebGL</td>
  </tr>
  <tr>
    <td align="center">Feedback board</td>
    <td align="center">Supabase</td>
  </tr>
  <tr>
    <td align="center">Contact form</td>
    <td align="center">Google Apps Script</td>
  </tr>
  <tr>
    <td align="center">AI assistant</td>
    <td align="center">Gemini API, Vercel Serverless Functions</td>
  </tr>
  <tr>
    <td align="center">Request flood protection</td>
    <td align="center">Vercel Routing Middleware, Vercel Firewall, Supabase</td>
  </tr>
  <tr>
    <td align="center">Hosting</td>
    <td align="center">Vercel</td>
  </tr>
  <tr>
    <td align="center">Repository</td>
    <td align="center">GitHub</td>
  </tr>
</table>

</div>

<h1 align="center">Environment variables</h1>

<p align="center">Set these in the Vercel project settings. Never commit real keys.</p>

<div align="center">

<table>
  <tr>
    <th width="330">Name</th>
    <th width="416">Used for</th>
  </tr>
  <tr>
    <td align="center"><code>GEMINI_API_KEY</code></td>
    <td align="center">AI assistant</td>
  </tr>
  <tr>
    <td align="center"><code>GEMINI_MODEL</code></td>
    <td align="center">Gemini model used by the assistant</td>
  </tr>
  <tr>
    <td align="center"><code>GITHUB_TOKEN</code></td>
    <td align="center">GitHub activity graph</td>
  </tr>
  <tr>
    <td align="center"><code>SUPABASE_URL</code></td>
    <td align="center">Request flood protection</td>
  </tr>
  <tr>
    <td align="center"><code>SUPABASE_SECRET_KEY</code></td>
    <td align="center">Request flood protection</td>
  </tr>
</table>

</div>

<h1 align="center">Project layout</h1>

```
├── index.html                  Main portfolio page
├── contact.html                Contact page
├── head.js                     Runs before the page shows: welcome screen check and scroll restore
├── style.css                   All styling
├── script.js                   All interactions, including the contact form that sends to my email
├── middleware.js               Blocks request floods and serves the shield status
├── chibbi.mp4                  Animated chibi
├── dannmark chibi.webp         Chibi fallback
├── danmark face chibi.png      AI assistant avatar
├── logo.PNG                    Site logo
├── Rosalejos Danmark CV.pdf    Downloadable CV
├── env.example                 Sample environment variables for the AI assistant
├── api/
│   ├── ai.js                   AI assistant endpoint
│   └── contributions.js        GitHub contributions endpoint
├── Projects/                   Project screenshots
├── Certificates/               Certificate images
└── Testimonials/               Testimonial photos
```

## Contact

- [LinkedIn](https://www.linkedin.com/in/danmark-rosalejos-2b89503b1/)
- [GitHub](https://github.com/DanmarkDev)
- [Discord](https://discord.com/users/886268388630990858)

© Danmark Rosalejos. All rights reserved.
