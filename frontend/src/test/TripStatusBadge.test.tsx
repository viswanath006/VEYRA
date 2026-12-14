import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TripStatusBadge } from '../components/trips/TripStatusBadge';

describe('TripStatusBadge', () => {
  it('renders each trip lifecycle status with readable label', () => {
    const { rerender } = render(<TripStatusBadge status="draft" />);
    expect(screen.getByText(/^draft$/i)).toBeInTheDocument();

    rerender(<TripStatusBadge status="planned" />);
    expect(screen.getByText(/^planned$/i)).toBeInTheDocument();

    rerender(<TripStatusBadge status="ongoing" />);
    expect(screen.getByText(/^ongoing$/i)).toBeInTheDocument();

    rerender(<TripStatusBadge status="completed" />);
    expect(screen.getByText(/^completed$/i)).toBeInTheDocument();

    rerender(<TripStatusBadge status="archived" />);
    expect(screen.getByText(/^archived$/i)).toBeInTheDocument();
  });
});
