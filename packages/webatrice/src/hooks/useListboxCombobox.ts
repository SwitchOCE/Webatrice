import { useEffect, useId, useRef, type KeyboardEvent, type MouseEvent, type RefObject } from 'react';

export interface ListboxComboboxOptions {
  /** How many options the listbox shows. */
  count: number;
  /** The listbox is showing its options. The combobox is expanded only with at least one. */
  open: boolean;
  /** The highlighted option, -1 for none. The caller owns it and resets it as its options change. */
  highlight: number;
  onHighlightChange: (index: number) => void;
  /** Takes the option at `index`: Enter on the highlight, or a click. */
  onAccept: (index: number) => void;
  /** Escape's first step: close the popup. */
  onClose: () => void;
  /**
   * A popup the first Escape closes is up: the listbox, or a status panel in
   * its place (searching, no matches). Defaults to an expanded listbox.
   */
  popupShown?: boolean;
  /** Down arrow with the list closed opens it. Without this the closed list leaves the arrows alone. */
  onOpen?: () => void;
  /** Enter with no option highlighted (quick add adds the typed text). Without this Enter is left alone. */
  onEnterWithoutOption?: () => void;
  /** Escape's second step, with no popup up (quick add clears the field). Without this Escape is left to the page. */
  onEscapeClosed?: () => void;
  /** Tab takes the highlighted option and lets focus move on (APG list autocomplete). */
  acceptOnTab?: boolean;
}

export interface ListboxComboboxInputProps {
  role: 'combobox';
  'aria-autocomplete': 'list';
  'aria-expanded': boolean;
  'aria-controls': string;
  'aria-activedescendant': string | undefined;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
}

export interface ListboxComboboxOptionProps {
  id: string;
  role: 'option';
  'aria-selected': boolean;
  ref: RefObject<HTMLLIElement | null> | undefined;
  onMouseEnter: () => void;
  onMouseDown: (event: MouseEvent) => void;
  onClick: () => void;
}

export interface ListboxCombobox {
  /** The listbox's id. Render the listbox at all times, `hidden` while closed: `aria-controls` points at it. */
  listboxId: string;
  /** Spread onto the text input. */
  inputProps: ListboxComboboxInputProps;
  /** Spread onto each option. */
  getOptionProps: (index: number) => ListboxComboboxOptionProps;
}

/**
 * An ARIA 1.2 combobox over a text input with a listbox popup: focus stays in
 * the input while ↑/↓ move the highlight (wrapping, announced through
 * `aria-activedescendant`), Enter takes the highlighted option, and Escape
 * closes the popup before anything else. Quick add and the chat mention
 * completer share it; what the options are, and what taking one does, stays
 * with the caller.
 */
export function useListboxCombobox({
  count,
  open,
  highlight,
  onHighlightChange,
  onAccept,
  onClose,
  popupShown,
  onOpen,
  onEnterWithoutOption,
  onEscapeClosed,
  acceptOnTab = false,
}: ListboxComboboxOptions): ListboxCombobox {
  const listboxId = useId();
  const activeOption = useRef<HTMLLIElement>(null);
  const expanded = open && count > 0;
  const active = expanded && highlight >= 0 && highlight < count ? highlight : -1;
  const optionId = (index: number) => `${listboxId}-option-${index}`;

  useEffect(() => {
    // jsdom has no scrollIntoView.
    activeOption.current?.scrollIntoView?.({ block: 'nearest' });
  }, [active]);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Keys that confirm an IME composition belong to the composition.
    if (event.nativeEvent.isComposing) {
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
        if (expanded) {
          onHighlightChange((active + 1) % count);
        } else if (onOpen) {
          onOpen();
          if (count > 0 && highlight < 0) {
            onHighlightChange(0);
          }
        } else {
          return;
        }
        break;
      case 'ArrowUp':
        if (!expanded) {
          return;
        }
        onHighlightChange(active < 0 ? count - 1 : (active - 1 + count) % count);
        break;
      case 'Enter':
        if (active >= 0) {
          onAccept(active);
        } else if (onEnterWithoutOption) {
          onEnterWithoutOption();
        } else {
          return;
        }
        break;
      case 'Tab':
        // Take the option and let focus move on.
        if (acceptOnTab && active >= 0 && !event.shiftKey) {
          onAccept(active);
        }
        return;
      case 'Escape':
        if (popupShown ?? expanded) {
          onClose();
        } else if (onEscapeClosed) {
          onEscapeClosed();
        } else {
          return;
        }
        // Escape was the combobox's: it doesn't also close a dialog or leave the game.
        event.stopPropagation();
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  return {
    listboxId,
    inputProps: {
      role: 'combobox',
      'aria-autocomplete': 'list',
      'aria-expanded': expanded,
      'aria-controls': listboxId,
      'aria-activedescendant': active >= 0 ? optionId(active) : undefined,
      onKeyDown,
    },
    getOptionProps: (index) => ({
      id: optionId(index),
      role: 'option',
      'aria-selected': index === active,
      ref: index === active ? activeOption : undefined,
      onMouseEnter: () => onHighlightChange(index),
      // Keep focus in the input, which owns the combobox.
      onMouseDown: (event) => event.preventDefault(),
      onClick: () => onAccept(index),
    }),
  };
}
