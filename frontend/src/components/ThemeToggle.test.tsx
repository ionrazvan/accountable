import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ThemeToggle } from './ThemeToggle';

const mode = () => document.documentElement.dataset.theme;
const button = (to: 'dark' | 'light') =>
  screen.getByRole('button', { name: `Switch to ${to} mode` });

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

afterEach(() => vi.restoreAllMocks());

it('starts in light mode when nothing is saved', () => {
  render(<ThemeToggle />);
  expect(button('dark')).toBeInTheDocument();
  expect(mode()).toBeUndefined();
});

it('switches to dark and back, saving the choice each time', async () => {
  render(<ThemeToggle />);
  await userEvent.click(button('dark'));
  expect(mode()).toBe('dark');
  expect(localStorage.getItem('theme')).toBe('dark');

  await userEvent.click(button('light'));
  expect(mode()).toBe('light');
  expect(localStorage.getItem('theme')).toBe('light');
});

it('offers light mode when the page opened in dark mode', () => {
  document.documentElement.dataset.theme = 'dark';
  render(<ThemeToggle />);
  expect(button('light')).toBeInTheDocument();
});

it('still switches both ways when the browser blocks local storage', async () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Access is denied', 'SecurityError');
  });
  render(<ThemeToggle />);
  await userEvent.click(button('dark'));
  expect(mode()).toBe('dark');
  await userEvent.click(button('light'));
  expect(mode()).toBe('light');
});
