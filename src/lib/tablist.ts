/**
 * WAI-ARIA Authoring Practices "Tabs" keyboard model (automatic activation):
 * Left/Right move to the previous/next tab and wrap around; Home and End go
 * to the first and last tab. Returns the index to select, or null when the
 * key is not part of the pattern (so the browser keeps its default action).
 */
export function nextTabIndex(key: string, current: number, count: number): number | null {
  if (count <= 0) return null;
  switch (key) {
    case 'ArrowRight':
      return (current + 1) % count;
    case 'ArrowLeft':
      return (current - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}
