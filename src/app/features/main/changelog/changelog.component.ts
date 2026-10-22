import { ChangeDetectionStrategy, Component, OnInit, signal } from '@angular/core';

interface Segment {
  text: string;
  kind: 'text' | 'bold' | 'code' | 'link';
  href?: string;
}

interface Group {
  title: string;
  items: Segment[][];
}

interface Release {
  version: string;
  date: string | null;
  groups: Group[];
}

/** Inline markdown subset used in CHANGELOG.md: **bold**, `code` and [links](url). */
function inline(text: string): Segment[] {
  const segments: Segment[] = [];
  const re = /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) segments.push({ text: text.slice(last, m.index), kind: 'text' });
    if (m[1] !== undefined) segments.push({ text: m[1], kind: 'bold' });
    else if (m[2] !== undefined) segments.push({ text: m[2], kind: 'code' });
    else segments.push({ text: m[3], kind: 'link', href: m[4] });
    last = m.index + m[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last), kind: 'text' });
  return segments;
}

/** Parses Keep-a-Changelog markdown into releases > groups > items. */
export function parseChangelog(markdown: string): Release[] {
  const releases: Release[] = [];
  let release: Release | null = null;
  let group: Group | null = null;
  for (const line of markdown.split(/\r?\n/)) {
    const version = /^##\s+\[?([^\]\s]+)\]?(?:\s+-\s+(\S+))?/.exec(line);
    if (version && line.startsWith('## ')) {
      release = { version: version[1], date: version[2] ?? null, groups: [] };
      releases.push(release);
      group = null;
      continue;
    }
    const heading = /^###\s+(.+)/.exec(line);
    if (heading && release) {
      group = { title: heading[1].trim(), items: [] };
      release.groups.push(group);
      continue;
    }
    const item = /^\s*-\s+(.+)/.exec(line);
    if (item && release) {
      if (!group) {
        group = { title: 'Changes', items: [] };
        release.groups.push(group);
      }
      group.items.push(inline(item[1]));
    }
  }
  return releases;
}

@Component({
  selector: 'app-changelog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './changelog.component.html',
})
export class ChangelogComponent implements OnInit {
  protected readonly releases = signal<Release[]>([]);
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');

  async ngOnInit(): Promise<void> {
    try {
      const response = await fetch('assets/CHANGELOG.md');
      if (!response.ok) throw new Error(String(response.status));
      this.releases.set(parseChangelog(await response.text()));
      this.state.set('ready');
    } catch {
      this.state.set('error');
    }
  }

  protected isSafe(href: string | undefined): boolean {
    return !!href && /^https?:\/\//.test(href);
  }
}
