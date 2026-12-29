import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { GalleryView } from './GalleryView';

afterEach(() => cleanup());

describe('GalleryView', () => {
  it('renders without crashing', () => {
    render(<GalleryView />);
    expect(screen.getByText('Gallery')).toBeDefined();
  });

  it('displays shot count in header', () => {
    render(<GalleryView />);
    expect(screen.getByText(/shots/)).toBeDefined();
  });

  it('toggles selection mode and shows selected count', () => {
    render(<GalleryView />);
    const selectButton = screen.getByRole('button', { name: 'Select' });
    fireEvent.click(selectButton);
    expect(screen.getByText(/0 Selected/)).toBeDefined();
  });

  it('filters shots by mode', () => {
    render(<GalleryView />);
    const photoButton = screen.getByRole('button', { name: /Photo/ });
    fireEvent.click(photoButton);
    expect(screen.getByText(/shots/)).toBeDefined();
  });

  it('opens shot detail on thumbnail click', () => {
    render(<GalleryView />);
    // Thumbnail buttons have the aspect-square class on the button itself
    const thumbnails = screen.getAllByRole('button').filter((b) =>
      b.classList.contains('aspect-square')
    );
    expect(thumbnails.length).toBeGreaterThan(0);
    fireEvent.click(thumbnails[0]);
    expect(screen.getByText(/Mode/)).toBeDefined();
  });

  it('shows inline status for download instead of alert', () => {
    render(<GalleryView />);
    const thumbnails = screen.getAllByRole('button').filter((b) =>
      b.classList.contains('aspect-square')
    );
    fireEvent.click(thumbnails[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Download shot' }));
    expect(screen.getByRole('status').textContent).toMatch(/Download started/i);
  });

  it('shares only the title and never leaks the page URL', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    render(<GalleryView />);
    const thumbnails = screen.getAllByRole('button').filter((b) =>
      b.classList.contains('aspect-square')
    );
    fireEvent.click(thumbnails[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Share shot' }));
    expect(share).toHaveBeenCalledWith({ title: expect.stringContaining('ProCam') });
    expect(share.mock.calls[0][0]).not.toHaveProperty('url');
  });

  it('clears hidden selections when the filter changes or selection mode exits', () => {
    render(<GalleryView />);
    fireEvent.click(screen.getByRole('button', { name: 'Select' }));
    const thumbnails = screen.getAllByRole('button').filter((b) =>
      b.classList.contains('aspect-square')
    );
    fireEvent.click(thumbnails[0]);
    expect(screen.getByText(/1 Selected/)).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: /Photo/ }));
    expect(screen.getByText(/0 Selected/)).toBeDefined();
    fireEvent.click(thumbnails[0]);
    expect(screen.getByText(/1 Selected/)).toBeDefined();
    fireEvent.click(screen.getByText(/1 Selected/));
    fireEvent.click(screen.getByRole('button', { name: 'Select' }));
    expect(screen.getByText(/0 Selected/)).toBeDefined();
  });
});
