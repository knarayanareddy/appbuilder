import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { ShotLog } from './ShotLog';

afterEach(() => cleanup());

describe('ShotLog', () => {
  it('renders without crashing', () => {
    render(<ShotLog />);
    expect(screen.getByText('Shot Log')).toBeDefined();
  });

  it('displays session count', () => {
    render(<ShotLog />);
    expect(screen.getByText(/sessions recorded/)).toBeDefined();
  });

  it('toggles entry expansion and shows detail actions', () => {
    render(<ShotLog />);
    const proEntry = screen.getByText('PRO');
    const row = proEntry.closest('button')!;
    expect(row.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(row);
    expect(row.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Open in Lightroom')).toBeNull();
    fireEvent.click(row);
    expect(row.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Open in Lightroom')).toBeDefined();
  });

  it('shows an inline status for simulated actions instead of a dead button', () => {
    render(<ShotLog />);
    fireEvent.click(screen.getByText('Export'));
    expect(screen.getByRole('status').textContent).toMatch(/simulated/i);
  });

  it('formats quoted shutter speeds without a trailing s', () => {
    render(<ShotLog />);
    const astro = screen.getByText('ASTRO');
    fireEvent.click(astro.closest('button')!);
    expect(screen.getAllByText('30"').length).toBeGreaterThan(0);
    expect(screen.queryByText('30"s')).toBeNull();
  });
});
