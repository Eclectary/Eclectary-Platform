import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { getCurrentUser } from '../services/authApi';
import { updateSellerCountry } from '../services/sellerApi';
import Profile from './Profile';

vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));
vi.mock('../services/authApi', () => ({ getCurrentUser: vi.fn() }));
vi.mock('../services/sellerApi', () => ({ updateSellerCountry: vi.fn() }));

const useAuthMock = vi.mocked(useAuth);

function CurrentLocation() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}</output>;
}

function renderProfile() {
  return render(
    <MemoryRouter initialEntries={['/account/profile']}>
      <Routes>
        <Route path="*" element={<><Profile /><CurrentLocation /></>} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Profile authenticated behavior', () => {
  it('loads and updates a seller shop country', async () => {
    const seller = { id: 8, email: 'seller@example.com', role: 'seller' as const, country: 'Canada' };
    useAuthMock.mockReturnValue({
      user: seller, token: 'stored-token', loading: false, login: vi.fn(), register: vi.fn(),
      becomeSeller: vi.fn(), logout: vi.fn(),
    });
    vi.mocked(getCurrentUser).mockResolvedValue(seller);
    vi.mocked(updateSellerCountry).mockResolvedValue({ ...seller, country: 'France' });
    const user = userEvent.setup();
    renderProfile();
    const field = await screen.findByLabelText('Shop country');
    await screen.findByDisplayValue('Canada');
    await user.clear(field);
    await user.type(field, ' France ');
    await user.click(screen.getByRole('button', { name: 'Save country' }));
    expect(updateSellerCountry).toHaveBeenCalledWith('France');
    expect(await screen.findByText('Shop country saved.')).toBeInTheDocument();
    expect(field).toHaveValue('France');
  });

  it('renders the validated AuthContext user and logs out through AuthContext', async () => {
    const logout = vi.fn();
    useAuthMock.mockReturnValue({
      user: { id: 7, email: 'member@example.com', role: 'customer' },
      token: 'stored-token',
      loading: false,
      login: vi.fn(),
      register: vi.fn(),
      becomeSeller: vi.fn(),
      logout,
    });
    const user = userEvent.setup();

    renderProfile();

    expect(screen.getAllByText('member@example.com').length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'Log out' }));
    expect(logout).toHaveBeenCalledOnce();
    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });

});
