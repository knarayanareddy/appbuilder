import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import App from './App';

afterEach(() => cleanup());

describe('App', () => {
  it('renders the shell and bottom navigation without crashing', () => {
    render(<App />);
    expect(screen.getByText('ProCam')).toBeDefined();
    expect(screen.getByText('Camera')).toBeDefined();
    expect(screen.getByText('Gallery')).toBeDefined();
    expect(screen.getByText('Shot Log')).toBeDefined();
    expect(screen.getByText('Settings')).toBeDefined();
  });

  it('exposes the control bar toggle state and honest GPS status', () => {
    render(<App />);
    const toggle = screen.getByRole('button', { name: 'Collapse pro controls' });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Expand pro controls' }).getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByText('GPS off')).toBeDefined();
  });
});
