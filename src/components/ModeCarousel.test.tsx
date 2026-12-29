import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { ModeCarousel } from './ModeCarousel';

afterEach(() => cleanup());

describe('ModeCarousel', () => {
  it('marks the current mode as pressed', () => {
    render(<ModeCarousel current="photo" onChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'PHOTO mode' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'VIDEO mode' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('calls onChange with the selected mode', () => {
    const onChange = vi.fn();
    render(<ModeCarousel current="photo" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'VIDEO mode' }));
    expect(onChange).toHaveBeenCalledWith('video');
  });
});
