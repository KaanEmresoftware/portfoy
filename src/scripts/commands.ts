import { contact, links, owner, projects, skills, terminal } from '../content/copy';

export interface Line {
  text: string;
  href?: string;
  tone?: 'dim' | 'strong';
}

export interface Actions {
  openProject(index: number): void;
  clear(): void;
  exit(): void;
}

export const commandNames = ['help', 'whoami', 'skills', 'projects', 'open', 'contact', 'clear', 'exit', 'sudo'];

const contactLines = (): Line[] =>
  [
    { label: 'github', value: `github.com/${owner.username}`, href: links.github },
    { label: 'linkedin', value: `linkedin.com/in/${owner.linkedin}`, href: links.linkedin },
  ].map((row) => ({ text: `${row.label.padEnd(9)}→ ${row.value}`, href: row.href, tone: 'strong' }));

export function runCommand(input: string, actions: Actions): Line[] {
  const [name = '', argument = ''] = input.trim().split(/\s+/);
  switch (name.toLowerCase()) {
    case '':
      return [];
    case 'help':
      return terminal.help.map((text) => ({ text }));
    case 'whoami':
      return [{ text: contact.whoami }];
    case 'skills':
      return [...Object.values(skills).map((entry) => ({ text: entry.skill })), { text: `stack: ${owner.stack.join(', ')}`, tone: 'dim' }];
    case 'projects':
      return projects.map((project, i) => ({ text: `${i + 1}. ${project.title} · ${project.language}` }));
    case 'open': {
      const index = Number(argument) - 1;
      if (!Number.isInteger(index) || !projects[index]) return [{ text: `kullanım: open 1-${projects.length}`, tone: 'strong' }];
      actions.openProject(index);
      return [{ text: `açılıyor: ${projects[index].title}`, tone: 'dim' }];
    }
    case 'contact':
      return contactLines();
    case 'clear':
      actions.clear();
      return [];
    case 'exit':
      actions.exit();
      return [];
    case 'sudo':
      return [{ text: terminal.sudo, tone: 'strong' }];
    default:
      return [{ text: `${terminal.unknown} ${name}`, tone: 'strong' }];
  }
}

const tones = { dim: 'text-dim', strong: 'text-strong' } as const;

export function printLines(container: HTMLElement, lines: Line[]): void {
  for (const line of lines) {
    const row = document.createElement('div');
    if (line.tone) row.className = tones[line.tone];
    if (line.href) {
      const anchor = document.createElement('a');
      anchor.href = line.href;
      anchor.rel = 'noopener noreferrer';
      anchor.className = 'inline-block min-h-6 underline';
      anchor.textContent = line.text;
      row.append(anchor);
    } else {
      row.textContent = line.text;
    }
    container.append(row);
  }
  container.scrollTop = container.scrollHeight;
}
