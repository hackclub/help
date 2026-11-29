// Fetches the programs that hackclub.com/programs lists and writes the ones
// that are currently running to src/events.json. Only "ongoing" programs with a
// Slack channel are kept, so ended or unlisted events never show up on the site.
// Each program's logo is downloaded to public/events/ because the API's logo URLs
// are signed and expire. Help channels come from scripts/help-channels.json.

import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const MAX_LOGO_PX = '256x256>';

const API_URL = 'https://hackclub.com/api/v1/events';
const OUT_PATH = new URL('../src/events.json', import.meta.url);
const LOGO_DIR = new URL('../public/events/', import.meta.url);
const HELP_MAP_PATH = new URL('./help-channels.json', import.meta.url);

const EXT_BY_TYPE = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/svg+xml': 'svg',
};

const res = await fetch(API_URL, { headers: { accept: 'application/json' } });
if (!res.ok) throw new Error(`Events API returned ${res.status}`);
const { data } = await res.json();

const helpChannels = JSON.parse(await readFile(HELP_MAP_PATH, 'utf8'));

const running = data
    .filter((e) => e.status === 'ongoing' && e.slackChannel)
    .sort((a, b) => a.name.localeCompare(b.name));

await mkdir(LOGO_DIR, { recursive: true });

async function downloadLogo(slug, logoUrl) {
    try {
        const logoRes = await fetch(logoUrl);
        if (!logoRes.ok) throw new Error(`HTTP ${logoRes.status}`);
        const type = (logoRes.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
        const ext = EXT_BY_TYPE[type] ?? 'png';
        const bytes = Buffer.from(await logoRes.arrayBuffer());
        const filename = `${slug}.${ext}`;
        const logoPath = fileURLToPath(new URL(filename, LOGO_DIR));
        await writeFile(logoPath, bytes);
        // Shrink to fit in 256px so phones don't download multi-megapixel art.
        await run('convert', [logoPath, '-resize', MAX_LOGO_PX, '-strip', '-quality', '82', logoPath]);
        return `events/${filename}`;
    } catch (err) {
        console.warn(`Warning: logo download failed for ${slug}: ${err.message}`);
        return null;
    }
}

const events = [];
for (const e of running) {
    const helpName = helpChannels[e.slug];
    events.push({
        slug: e.slug,
        name: e.name,
        channel: `#${e.slackChannel}`,
        link: e.slackUrl ?? e.url,
        helpChannel: helpName ? `#${helpName}` : null,
        helpLink: helpName ? `https://hackclub.slack.com/channels/${helpName}` : null,
        logo: e.logoUrl ? await downloadLogo(e.slug, e.logoUrl) : null,
        url: e.url,
    });
}

await writeFile(OUT_PATH, JSON.stringify(events, null, 4) + '\n');

const logoCount = events.filter((e) => e.logo).length;
const helpCount = events.filter((e) => e.helpChannel).length;
console.log(`Wrote ${events.length} running programs to src/events.json (${logoCount} logos, ${helpCount} help channels)`);
