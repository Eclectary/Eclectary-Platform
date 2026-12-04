import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import MainLayout from './MainLayout';

vi.mock('../components/Navbar', () => ({ default: () => <nav aria-label="Main navigation" /> }));

describe('MainLayout footer', () => {
  it.each(['/', '/about'])('renders one footer after the page content at %s', (path) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path={path} element={<div>Page content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const footer = screen.getByRole('contentinfo', { name: 'Site footer' });
    expect(screen.getAllByRole('contentinfo')).toHaveLength(1);
    expect(screen.getByRole('main').nextElementSibling).toBe(footer);
    expect(within(footer).getByRole('link', { name: 'All Products' })).toHaveAttribute('href', '/shop');
  });
});
