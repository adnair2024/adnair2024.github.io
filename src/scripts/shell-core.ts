// Pure shell logic: no DOM access, so it can be unit tested.

export type Workspace = 'home' | 'projects' | 'blog';

export interface ShellPost {
  date: string;
  title: string;
  slug?: string; // file name without .html, e.g. "termwerm"
  url?: string; // same-origin path, e.g. /blog/post/termwerm.html
  tags?: string[];
  blurb?: string;
}

export interface ShellData {
  projects: { name: string; url: string }[];
  posts: ShellPost[];
  securityTxt: string;
  links?: { github: string; email: string; resume?: string };
}

export interface Line {
  text: string;
  kind?: 'cmd' | 'muted' | 'err' | 'ok';
  href?: string;
  linkText?: string; // shown in place of the raw href
}

export interface Result {
  lines: Line[];
  clear?: boolean;
  /** Played one chunk at a time, `delay` ms apart (all at once under reduced motion). */
  stream?: Line[][];
  delay?: number;
  effect?: 'panic';
  /** Same-origin page to open once the output has shown. */
  navigate?: string;
}

export interface Ctx {
  data: ShellData;
  goto(ws: Workspace): void;
  cwd?: Workspace;
}

type Handler = (args: string[], ctx: Ctx) => Result;

const plain = (text: string, kind?: Line['kind']): Result => ({
  lines: text.split('\n').map((t) => ({ text: t, kind })),
});
const err = (text: string) => plain(text, 'err');
const none: Result = { lines: [] };
const trimSlash = (s: string) => (s.length > 1 ? s.replace(/\/+$/, '') : s);

/** '~/blog', '/blog/', 'blog' and '..' from a sub-directory all become a workspace name. */
function resolveDir(arg: string | undefined, cwd: Workspace = 'home'): Workspace | null {
  if (arg === undefined || arg === '' || arg === '~' || arg === '~/' || arg === '/') return 'home';
  let t = trimSlash(arg).replace(/^~\//, '').replace(/^\//, '');
  if (t === '..') return 'home';
  if (t === '.') return cwd;
  t = t.replace(/^\.\.\//, '');
  return t === 'projects' || t === 'blog' ? t : null;
}

/** Finds a post from 'termwerm', 'termwerm.md', 'blog/termwerm.md' or '~/blog/termwerm.html'. */
function findPost(arg: string, data: ShellData): ShellPost | undefined {
  const name = arg.replace(/^.*\//, '').replace(/\.(md|html)$/, '').toLowerCase();
  return data.posts.find((p) => p.slug && p.url && p.slug.toLowerCase() === name);
}

const postFile = (p: ShellPost) => `${p.slug}.md`;

const FILES = ['about.txt', 'experience.txt', 'security.txt'];
const DIRS = ['projects', 'blog'];

const HELP = `commands:
  whoami            who is this
  ls [dir]          list files: ls, ls projects, ls blog
  cd <dir>          ~, ~/projects, ~/blog, ..
  cat <file>        about.txt, experience.txt, security.txt
  cat <post>.md     open a blog post (ls blog to see them)
  grep <word>       search blog posts
  open <name>       a project, github or resume
  mail              email me
  neofetch          system info
  clear             clear the screen
tab completes, up and down walk your history.`;

const PACMAN: Line[][] = [
  [{ text: ':: Synchronizing package databases...' }],
  [{ text: ' core is up to date', kind: 'muted' }, { text: ' extra is up to date', kind: 'muted' }],
  [{ text: ':: Starting full system upgrade...' }, { text: 'resolving dependencies...', kind: 'muted' }],
  [{ text: 'Packages (3)  neovim  hyprland  coffee' }],
  [{ text: ':: Proceed with installation? [Y/n] y' }],
  [{ text: '(1/3) upgrading neovim      [##########] 100%', kind: 'ok' }],
  [{ text: '(2/3) upgrading hyprland    [##########] 100%', kind: 'ok' }],
  [{ text: '(3/3) upgrading coffee      [##########] 100%', kind: 'ok' }],
  [{ text: ':: done. nothing was installed; this is a static site.', kind: 'muted' }],
];

const PANIC: Line[][] = [
  [{ text: "rm: descending into '/'", kind: 'err' }],
  [{ text: 'removed /home/ashwin/projects', kind: 'err' }],
  [{ text: 'removed /usr/bin/nvim', kind: 'err' }],
  [{ text: 'removed /boot', kind: 'err' }],
  [{ text: '[    0.000000] Kernel panic - not syncing: VFS: Unable to mount root fs', kind: 'err' }],
  [{ text: '[    0.000001] ---[ end Kernel panic ]---', kind: 'err' }],
  [{ text: '...just kidding. nothing was deleted. this is a static site.', kind: 'muted' }],
];

const NEOFETCH = `      /\\        ashwin@arch
     /  \\       -----------
    /\\   \\      os      arch linux
   /  __  \\     wm      hyprland
  /  (  )  \\    editor  neovim
 / __|  |__\\\\   langs   go, python, lua
/.\`        \`.\\  job     sysadmin, healthcare
                site    strict csp, no trackers`;

const ABOUT = `sysadmin in healthcare IT, moving into security.
I build small, fast linux tools in go, and an RPG bot for discord.`;

const EXPERIENCE = `systems administrator, neuroscience clinic
athenaPractice EHR, HIPAA-regulated environment
B.S. computer information systems, loyola new orleans, cum laude`;

const SECURITY_NOTE = `# found something? tell me. no third-party scripts,
# no trackers, strict CSP. same file lives at /.well-known/`;

export const commands: Record<string, Handler> = {
  help: () => plain(HELP),
  whoami: () => plain('Ashwin Nair. sysadmin in healthcare IT, building security tools in go.'),
  neofetch: () => plain(NEOFETCH),
  clear: () => ({ lines: [], clear: true }),

  ls: ([arg], { data, cwd }) => {
    const target = arg === undefined ? cwd ?? 'home' : resolveDir(arg, cwd);
    if (target === 'home') return plain('about.txt  experience.txt  security.txt  projects/  blog/');
    if (target === 'projects') return plain(data.projects.map((p) => p.name).join('  '));
    if (target === 'blog') {
      return data.posts.length
        ? plain(data.posts.map((p) => (p.slug ? `${p.date}  ${postFile(p)}  ${p.title}` : `${p.date}  ${p.title}`)).join('\n'))
        : plain('(empty)', 'muted');
    }
    return err(`ls: cannot access '${arg}': no such file or directory`);
  },

  cat: ([arg], { data, goto }) => {
    if (!arg) return err('cat: missing file. try: cat about.txt');
    if (arg === 'about.txt') return plain(ABOUT);
    if (arg === 'experience.txt') {
      goto('home');
      return plain(EXPERIENCE);
    }
    if (arg === 'security.txt') return plain(`${data.securityTxt}\n\n${SECURITY_NOTE}`);
    const post = findPost(arg, data);
    if (post?.url) {
      return {
        lines: [
          { text: `opening ${post.title}`, kind: 'muted' },
          { text: '→ ', href: post.url, linkText: post.url },
        ],
        navigate: post.url,
      };
    }
    return err(`cat: ${arg}: no such file`);
  },

  grep: (args, { data }) => {
    const words = args.filter((a) => !a.startsWith('-')).map((a) => a.toLowerCase().replace(/^["']|["']$/g, ''));
    if (words.length === 0) return err('grep: missing word. try: grep neovim');
    const hay = (p: ShellPost) => [p.title, p.slug ?? '', p.blurb ?? '', ...(p.tags ?? [])].join(' ').toLowerCase();
    const hits = data.posts.filter((p) => words.every((w) => hay(p).includes(w)));
    if (hits.length === 0) return plain(`no posts match "${words.join(' ')}"`, 'muted');
    return {
      lines: hits.map((p) =>
        p.url
          ? { text: `${p.date}  `, href: p.url, linkText: p.slug ? postFile(p) : p.title }
          : { text: `${p.date}  ${p.title}` },
      ),
    };
  },

  mail: (_args, { data }) => {
    const email = data.links?.email;
    if (!email) return err('mail: no address configured');
    return { lines: [{ text: '→ ', href: `mailto:${email}`, linkText: email }] };
  },

  pacman: (args) => {
    if (args.some((a) => /^-S[a-z]*$/.test(a) && a.includes('y') && a.includes('u')))
      return { lines: [], stream: PACMAN, delay: 280 };
    return err('error: you cannot perform this operation unless you are root. (try pacman -Syu)');
  },

  cd: ([arg], ctx) => {
    const target = resolveDir(arg, ctx.cwd);
    if (!target) return err(`cd: no such directory: ${arg}`);
    ctx.cwd = target;
    ctx.goto(target);
    return none;
  },

  open: ([arg], { data, goto }) => {
    const links = data.links;
    if (arg === 'github' && links) return { lines: [{ text: '→ ', href: links.github }] };
    if (arg === 'resume' || arg === 'resume.pdf') {
      if (links?.resume) return { lines: [{ text: '→ ', href: links.resume, linkText: 'resume.pdf' }] };
      return err('open: resume.pdf is not up yet. try: mail');
    }
    const project = data.projects.find((p) => p.name === arg);
    if (!project) return err(`open: unknown project: ${arg ?? ''}`.trimEnd());
    goto('projects');
    return { lines: [{ text: '→ ', href: project.url }] };
  },

  // easter eggs, intentionally absent from `help`
  sudo: () => err('nice try. visitor is not in the sudoers file.'),

  rm: (args) => {
    const flags = args.filter((a) => a.startsWith('-')).join('');
    const targets = args.filter((a) => !a.startsWith('-'));
    if (/r/i.test(flags) && targets.some((t) => t === '/' || t === '/*' || t === '~' || t === '~/'))
      return { lines: [], stream: PANIC, delay: 350, effect: 'panic' };
    return err('rm: nice try.');
  },
};

export function run(input: string, ctx: Ctx): Result {
  const words = input.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return none;
  const [name, ...args] = words;
  const handler = Object.hasOwn(commands, name.toLowerCase()) ? commands[name.toLowerCase()] : undefined;
  if (!handler) return err(`${name}: command not found. try help`);
  return handler(args, ctx);
}

// ---- tab completion ----

export interface Completion {
  value: string; // new input value
  options: string[]; // printed when ambiguous
}

function commonPrefix(items: string[]): string {
  return items.reduce((a, b) => {
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    return a.slice(0, i);
  });
}

function argCandidates(cmd: string, data: ShellData): string[] {
  const posts = data.posts.filter((p) => p.slug && p.url).map(postFile);
  switch (cmd) {
    case 'ls':
      return DIRS;
    case 'cat':
      return [...FILES, ...posts];
    case 'cd':
      return ['~', ...DIRS];
    case 'open':
      return [
        ...data.projects.map((p) => p.name),
        ...(data.links ? ['github'] : []),
        ...(data.links?.resume ? ['resume'] : []),
      ];
    case 'grep':
      return [...new Set(data.posts.flatMap((p) => p.tags ?? []))];
    case 'pacman':
      return ['-Syu'];
    default:
      return [];
  }
}

export function complete(input: string, data: ShellData): Completion {
  const trailing = /\s$/.test(input);
  const words = input.trimStart().split(/\s+/).filter(Boolean);
  const done: Completion = { value: input, options: [] };

  let candidates: string[];
  let prefix: string;
  let head: string;

  if (words.length === 0 || (words.length === 1 && !trailing)) {
    prefix = words[0] ?? '';
    head = '';
    candidates = Object.keys(commands);
  } else {
    const cmd = words[0].toLowerCase();
    prefix = trailing ? '' : words[words.length - 1];
    head = (trailing ? words : words.slice(0, -1)).join(' ') + ' ';
    if (words.length - (trailing ? 0 : 1) !== 1) return done; // only the first argument completes
    candidates = argCandidates(cmd, data);
  }

  const bare = prefix.replace(/\/$/, '');
  const matches = candidates.filter((c) => c.startsWith(bare)).sort((a, b) => a.localeCompare(b));
  if (matches.length === 0) return done;
  if (matches.length === 1) {
    const only = matches[0];
    const isFirst = head === '';
    return { value: head + only + (isFirst || !/\.(txt|md)$/.test(only) ? ' ' : ''), options: [] };
  }
  const common = commonPrefix(matches);
  return { value: head + common, options: matches };
}

// ---- history ----

export class History {
  private items: string[] = [];
  private pos = 0; // === items.length means "fresh input"
  private draft = '';

  push(entry: string) {
    if (entry.trim() && this.items[this.items.length - 1] !== entry) this.items.push(entry);
    this.pos = this.items.length;
    this.draft = '';
  }

  up(current: string): string {
    if (this.items.length === 0) return current;
    if (this.pos === this.items.length) this.draft = current;
    this.pos = Math.max(0, this.pos - 1);
    return this.items[this.pos];
  }

  down(current: string): string {
    if (this.pos >= this.items.length) return current;
    this.pos++;
    return this.pos === this.items.length ? this.draft : this.items[this.pos];
  }
}
