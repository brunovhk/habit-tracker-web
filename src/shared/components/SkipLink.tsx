/** Where the skip link lands; give `<main>` this id and `tabIndex={-1}`. */
export const MAIN_CONTENT_ID = 'main-content';

/** The first thing a keyboard user tabs to: it jumps over the navigation to the page itself. */
export function SkipLink() {
  return (
    <a
      href={`#${MAIN_CONTENT_ID}`}
      onClick={(event) => {
        // Focus the target directly: it works with the router and keeps the URL clean.
        event.preventDefault();
        document.getElementById(MAIN_CONTENT_ID)?.focus();
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-indigo-600"
    >
      Skip to main content
    </a>
  );
}
