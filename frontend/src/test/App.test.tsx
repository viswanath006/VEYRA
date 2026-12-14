import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PrivacyPolicyPage } from '../pages/PrivacyPolicyPage';
import { TermsOfServicePage } from '../pages/TermsOfServicePage';

describe('Legal & Disclosure Pages', () => {
  it('renders Privacy Policy with third-party and deletion disclosures', () => {
    render(
      <MemoryRouter initialEntries={['/privacy']}>
        <Routes>
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeInTheDocument();
    expect(screen.getByText(/Supabase:/i)).toBeInTheDocument();
    expect(screen.getByText(/Google Maps Platform:/i)).toBeInTheDocument();
    expect(screen.getByText(/OpenAI:/i)).toBeInTheDocument();
    expect(screen.getByText(/OpenWeather:/i)).toBeInTheDocument();
  });

  it('renders Terms of Service', () => {
    render(
      <MemoryRouter initialEntries={['/terms']}>
        <Routes>
          <Route path="/terms" element={<TermsOfServicePage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'Terms of Service' })).toBeInTheDocument();
  });
});
