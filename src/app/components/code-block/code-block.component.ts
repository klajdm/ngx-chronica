import { ChangeDetectionStrategy, Component, OnDestroy, computed, input, signal } from '@angular/core';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';

hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('bash', bash);

export type CodeLanguage = 'auto' | 'ts' | 'html' | 'css' | 'bash' | 'text';

const HLJS_NAME = { ts: 'typescript', html: 'xml', css: 'css', bash: 'bash' } as const;

function detect(code: string): Exclude<CodeLanguage, 'auto' | 'text'> {
  const t = code.trimStart();
  if (/^</.test(t)) return 'html';
  if (/^(npm|npx|yarn|pnpm|git|ng|cd)\s/.test(t)) return 'bash';
  if (/^(import|export|const|let|class|@)/.test(t) || /^\w+\s*[:=]\s*[\[{'"`\w]/.test(t)) return 'ts';
  if (/(--[\w-]+\s*:|^[\w.:#-]+\s*\{|^\/\*)/m.test(t)) return 'css';
  return 'ts';
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * The one code block used across the whole site: same surface, spacing, typography and syntax colours
 * everywhere, with a Copy button pinned to the top right corner of the box. Highlighting by highlight.js.
 */
@Component({
  selector: 'app-code-block',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: block; min-width: 0; max-width: 100%; }
    pre { color-scheme: dark; scrollbar-width: thin; scrollbar-color: #475569 transparent; }
    pre::-webkit-scrollbar { height: 8px; }
    pre::-webkit-scrollbar-track { background: transparent; }
    pre::-webkit-scrollbar-thumb { background: #475569; border-radius: 4px; }
    pre::-webkit-scrollbar-thumb:hover { background: #64748b; }
    :host ::ng-deep .hljs-comment, :host ::ng-deep .hljs-quote { color: #64748b; font-style: italic; }
    :host ::ng-deep .hljs-string, :host ::ng-deep .hljs-attr + .hljs-string { color: #86efac; }
    :host ::ng-deep .hljs-keyword, :host ::ng-deep .hljs-selector-tag, :host ::ng-deep .hljs-built_in { color: #c4b5fd; }
    :host ::ng-deep .hljs-title, :host ::ng-deep .hljs-name, :host ::ng-deep .hljs-type, :host ::ng-deep .hljs-class { color: #7dd3fc; }
    :host ::ng-deep .hljs-attr, :host ::ng-deep .hljs-attribute, :host ::ng-deep .hljs-variable, :host ::ng-deep .hljs-property { color: #7dd3fc; }
    :host ::ng-deep .hljs-number, :host ::ng-deep .hljs-literal, :host ::ng-deep .hljs-meta { color: #fdba74; }
  `,
  template: `
    <div class="code-block relative my-4 rounded-lg border border-slate-800 bg-slate-950 text-slate-200">
      @if (title()) {
        <div class="flex h-10 items-center border-b border-slate-800 px-4 pr-24 text-xs font-medium text-slate-400">{{ title() }}</div>
      }
      <button
        type="button"
        class="absolute right-2 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        [style.top.px]="title() ? 7 : 8"
        [attr.aria-label]="copied() ? 'Copied to clipboard' : 'Copy code to clipboard'"
        (click)="copy()"
      >
        {{ copied() ? 'Copied!' : 'Copy' }}
      </button>
      <pre class="overflow-x-auto p-4 text-sm leading-relaxed font-mono" [class.pr-20]="!title()" tabindex="0"><code [innerHTML]="html()"></code></pre>
      <span class="sr-only" aria-live="polite">{{ copied() ? 'Copied to clipboard' : '' }}</span>
    </div>
  `,
})
export class CodeBlockComponent implements OnDestroy {
  readonly code = input.required<string>();
  readonly language = input<CodeLanguage>('auto');
  readonly title = input<string>('');

  readonly copied = signal(false);

  protected readonly html = computed(() => {
    const code = this.code().replace(/\n+$/, '');
    const requested = this.language();
    if (requested === 'text') return escapeHtml(code);
    const language = requested === 'auto' ? detect(code) : requested;
    return hljs.highlight(code, { language: HLJS_NAME[language], ignoreIllegals: true }).value;
  });

  private timer: ReturnType<typeof setTimeout> | undefined;

  async copy(): Promise<void> {
    const text = this.code().replace(/\n+$/, '');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // insecure context / permission denied: fall back to a hidden textarea
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(area);
      area.select();
      try {
        if (!document.execCommand('copy')) return;
      } finally {
        document.body.removeChild(area);
      }
    }
    this.copied.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.copied.set(false), 2000);
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
  }
}
