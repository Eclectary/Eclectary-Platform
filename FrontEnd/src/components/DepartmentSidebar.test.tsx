import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import DepartmentSidebar from './DepartmentSidebar';

const baseProps = {
  categories: [],
  activeCategory: '',
  activeSubcategory: '',
  activeIntention: '',
  activePrice: '',
  priceBuckets: [{ id: 'under-25', label: 'Under $25' }],
  intentions: ['Protection'],
  materials: ['Clay'],
  colors: ['Blue'],
  countries: ['Canada'],
  activeMaterials: [],
  activeColors: [],
  activeCountry: '',
  personalizable: false,
  madeToOrder: false,
  openSections: { categories: false, intentions: false, price: true },
  onSectionToggle: vi.fn(),
  onCategorySelect: vi.fn(),
  onIntentionSelect: vi.fn(),
  onPriceSelect: vi.fn(),
  onFilterSelect: vi.fn(),
  onMultiFilterToggle: vi.fn(),
  onClear: vi.fn(),
};

describe('DepartmentSidebar', () => {
  it('orders the filter sections', () => {
    const { container } = render(<DepartmentSidebar {...baseProps} department="purely-handmade" />);
    const headings = Array.from(container.querySelectorAll('.department-sidebar__section > summary'))
      .map((heading) => heading.textContent?.trim());
    expect(headings).toEqual(['Shop by Intention', 'Price', 'Special Offers', 'Customizable', 'Material', 'Color', 'Shop Location']);
  });

  it.each(['purely-handmade', 'custom-printing'] as const)('shows physical filters in %s without category navigation', (department) => {
    render(<DepartmentSidebar {...baseProps} department={department} />);
    expect(screen.getByText('Material')).toBeInTheDocument();
    expect(screen.queryByText('Categories')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Material'));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Clay' }));
    expect(baseProps.onMultiFilterToggle).toHaveBeenCalledWith('material', 'Clay');
  });

  it('omits physical filters for digital products', () => {
    render(<DepartmentSidebar {...baseProps} department="digital-creations" />);
    expect(screen.queryByText('Material')).not.toBeInTheDocument();
    expect(screen.getByText('Color')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Special Offers'));
    expect(screen.queryByRole('checkbox', { name: 'Free Shipping' })).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'On Sale' })).toBeDisabled();
  });

  it('explains unavailable offers without enabling them', () => {
    render(<DepartmentSidebar {...baseProps} department="purely-handmade" />);
    fireEvent.click(screen.getByText('Special Offers'));
    expect(screen.getByRole('checkbox', { name: 'Free Shipping' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'On Sale' })).toBeDisabled();
    expect(screen.getByText(/product shipping eligibility/)).toBeInTheDocument();
    expect(screen.getByText(/product discounts/)).toBeInTheDocument();
  });
});
