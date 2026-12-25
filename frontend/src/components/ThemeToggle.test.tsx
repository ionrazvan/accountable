import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it } from 'vitest';
import { ThemeToggle } from './ThemeToggle';

const mode = () => document.documentElement.dataset.theme;
const button = (to: 'dark' | 'light') =>
  screen.getByRole('button', { name: `Switch to ${to} mode` });

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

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
