import { contact, terminal as copy } from '../content/copy';
import { type Actions, commandNames, printLines, runCommand } from './commands';
import { query } from './dom';
import type { Scroll } from './scroll';

export class Terminal {
  enabled = false;

  private readonly dialog = query<HTMLDialogElement>('#terminal-overlay');
  private readonly output = query('#terminal-output');
  private readonly input = query<HTMLInputElement>('#terminal-input');
  private readonly closeButton = query<HTMLButtonElement>('#terminal-close');
  private readonly history: string[] = [];
  private historyIndex = 0;
  private returnFocus: HTMLElement | null = null;
  private readonly actions: Actions;

  constructor(
    private readonly scroll: Scroll,
    openProject: (index: number) => void,
  ) {
    this.actions = {
      openProject: (index) => {
        this.close();
        openProject(index);
      },
      clear: () => this.output.replaceChildren(),
      exit: () => this.close(),
    };

    this.closeButton.addEventListener('click', () => this.close());
    this.dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      this.close();
    });
    query<HTMLFormElement>('#terminal-form').addEventListener('submit', (event) => {
      event.preventDefault();
      this.submit();
    });
    this.input.addEventListener('keydown', (event) => this.onInputKey(event));
    this.closeButton.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return;
      event.preventDefault();
      this.input.focus();
    });

    window.addEventListener('keydown', (event) => {
      const wanted = event.key === '~' || event.key === '"' || event.code === 'Backquote';
      const shortcut = event.metaKey || (event.ctrlKey && !event.getModifierState('AltGraph'));
      if (!wanted || shortcut || this.dialog.open || event.target instanceof HTMLInputElement) return;
      event.preventDefault();
      this.open();
    });
  }

  open(): void {
    if (!this.enabled || this.dialog.open) return;
    this.returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.dialog.showModal();
    this.scroll.lock(true);
    if (!this.output.childElementCount) printLines(this.output, [{ text: copy.welcome, tone: 'dim' }]);
    this.input.focus();
  }

  close(): void {
    if (!this.dialog.open) return;
    this.dialog.close();
    this.scroll.lock(false);
    this.returnFocus?.focus({ preventScroll: true });
  }

  private submit(): void {
    const command = this.input.value.trim();
    this.input.value = '';
    if (!command) return;
    this.history.push(command);
    this.historyIndex = this.history.length;
    printLines(this.output, [{ text: `${contact.prompt} ${command}`, tone: 'dim' }]);
    printLines(this.output, runCommand(command, this.actions));
  }

  private onInputKey(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const step = event.key === 'ArrowUp' ? -1 : 1;
      this.historyIndex = Math.min(Math.max(this.historyIndex + step, 0), this.history.length);
      this.input.value = this.history[this.historyIndex] ?? '';
    } else if (event.key === 'Tab') {
      event.preventDefault();
      if (event.shiftKey || !this.complete()) this.closeButton.focus();
    }
  }

  private complete(): boolean {
    const typed = this.input.value;
    if (!typed) return false;
    const matches = commandNames.filter((name) => name.startsWith(typed));
    if (!matches.length || (matches.length === 1 && matches[0] === typed)) return false;
    if (matches.length === 1) this.input.value = `${matches[0]} `;
    else printLines(this.output, [{ text: matches.join('  '), tone: 'dim' }]);
    return true;
  }
}
