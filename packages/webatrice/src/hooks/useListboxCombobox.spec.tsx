import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import { useListboxCombobox, type ListboxComboboxOptions } from './useListboxCombobox';

const OPTIONS = ['Alpha', 'Beta', 'Gamma'];

type Overrides = Partial<Omit<ListboxComboboxOptions, 'highlight' | 'onHighlightChange'>> & { initialHighlight?: number };

function Harness({ initialHighlight = 0, open = true, ...options }: Overrides) {
  const [highlight, setHighlight] = useState(initialHighlight);
  const { listboxId, inputProps, getOptionProps } = useListboxCombobox({
    count: OPTIONS.length,
    open,
    highlight,
    onHighlightChange: setHighlight,
    onAccept: vi.fn(),
    onClose: vi.fn(),
    ...options,
  });
  return (
    <div onKeyDown={options.onEscapeClosed ? undefined : pageKeyDown}>
      <input aria-label="Search" {...inputProps} />
      <ul id={listboxId} role="listbox" hidden={!inputProps['aria-expanded']}>
        {OPTIONS.map((name, index) => <li key={name} {...getOptionProps(index)}>{name}</li>)}
      </ul>
    </div>
  );
}

const pageKeyDown = vi.fn();
const input = () => screen.getByRole('combobox', { name: 'Search' });
const press = (key: string, init: Partial<KeyboardEventInit> = {}) => fireEvent.keyDown(input(), { key, ...init });

beforeEach(() => {
  pageKeyDown.mockClear();
});

describe('useListboxCombobox', () => {
  it('is an expanded combobox that points at its listbox and highlighted option', () => {
    render(<Harness initialHighlight={1} />);
    const options = screen.getAllByRole('option');
    expect(input()).toHaveAttribute('aria-autocomplete', 'list');
    expect(input()).toHaveAttribute('aria-expanded', 'true');
    expect(input()).toHaveAttribute('aria-controls', screen.getByRole('listbox').id);
    expect(input()).toHaveAttribute('aria-activedescendant', options[1].id);
    expect(options.map((o) => o.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
  });

  it('stays collapsed with no options, still pointing at the hidden listbox', () => {
    render(<Harness count={0} />);
    expect(input()).toHaveAttribute('aria-expanded', 'false');
    expect(input()).not.toHaveAttribute('aria-activedescendant');
    expect(document.getElementById(input().getAttribute('aria-controls')!)).toHaveAttribute('hidden');
  });

  it('moves the highlight with the arrows, wrapping at both ends', () => {
    render(<Harness initialHighlight={2} />);
    const active = () => document.getElementById(input().getAttribute('aria-activedescendant') ?? '')?.textContent;
    press('ArrowDown');
    expect(active()).toBe('Alpha');
    press('ArrowUp');
    expect(active()).toBe('Gamma');
    press('ArrowUp');
    expect(active()).toBe('Beta');
  });

  it('takes the highlighted option with Enter or a click, keeping focus in the input', () => {
    const onAccept = vi.fn();
    render(<Harness initialHighlight={1} onAccept={onAccept} />);
    press('Enter');
    expect(onAccept).toHaveBeenLastCalledWith(1);
    const gamma = screen.getByRole('option', { name: 'Gamma' });
    expect(fireEvent.mouseDown(gamma)).toBe(false);
    fireEvent.click(gamma);
    expect(onAccept).toHaveBeenLastCalledWith(2);
  });

  it('leaves Enter and the arrows alone while closed, unless told what they do', () => {
    const onAccept = vi.fn();
    const { unmount } = render(<Harness open={false} onAccept={onAccept} />);
    expect(press('Enter')).toBe(true);
    expect(press('ArrowDown')).toBe(true);
    expect(onAccept).not.toHaveBeenCalled();
    unmount();

    const onOpen = vi.fn();
    const onEnterWithoutOption = vi.fn();
    render(<Harness open={false} initialHighlight={-1} onOpen={onOpen} onEnterWithoutOption={onEnterWithoutOption} />);
    expect(press('ArrowDown')).toBe(false);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(press('Enter')).toBe(false);
    expect(onEnterWithoutOption).toHaveBeenCalledTimes(1);
  });

  it('closes with the first Escape without it reaching the page, and leaves the next to the page', () => {
    const onClose = vi.fn();
    const { rerender } = render(<Harness onClose={onClose} />);
    press('Escape');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(pageKeyDown).not.toHaveBeenCalled();

    rerender(<Harness open={false} onClose={onClose} />);
    press('Escape');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(pageKeyDown).toHaveBeenCalledTimes(1);
  });

  it('runs the second step on the next Escape when it has one', () => {
    const onClose = vi.fn();
    const onEscapeClosed = vi.fn();
    render(<Harness open={false} onClose={onClose} onEscapeClosed={onEscapeClosed} />);
    expect(press('Escape')).toBe(false);
    expect(onEscapeClosed).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes a status popup in the listbox\'s place on the first Escape', () => {
    const onClose = vi.fn();
    const onEscapeClosed = vi.fn();
    render(<Harness count={0} popupShown onClose={onClose} onEscapeClosed={onEscapeClosed} />);
    press('Escape');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onEscapeClosed).not.toHaveBeenCalled();
  });

  it('takes the option on Tab only when asked, and lets focus move on', () => {
    const onAccept = vi.fn();
    const { unmount } = render(<Harness onAccept={onAccept} />);
    expect(press('Tab')).toBe(true);
    expect(onAccept).not.toHaveBeenCalled();
    unmount();

    render(<Harness onAccept={onAccept} acceptOnTab />);
    expect(press('Tab', { shiftKey: true })).toBe(true);
    expect(onAccept).not.toHaveBeenCalled();
    expect(press('Tab')).toBe(true);
    expect(onAccept).toHaveBeenCalledWith(0);
  });

  it('leaves keys that confirm an IME composition to the composition', () => {
    const onAccept = vi.fn();
    render(<Harness onAccept={onAccept} />);
    expect(press('Enter', { isComposing: true })).toBe(true);
    expect(onAccept).not.toHaveBeenCalled();
  });
});
