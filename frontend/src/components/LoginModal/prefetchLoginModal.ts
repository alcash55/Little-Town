/** Starts downloading the login dialog chunk before it is needed. */
export function prefetchLoginModal(): void {
  void import('./LoginModal').catch((error: Error) => {
    console.warn('login modal: prefetch failed', { error });
  });
}
