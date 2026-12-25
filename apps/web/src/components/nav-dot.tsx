/**
 * Under the icons of a navigation of three. One dot for all of them: it goes from the page that
 * was left to the one that is on, the `at`th.
 */
export const NavDot = ({ at }: { at: number }) => (
  <span
    aria-hidden="true"
    style={{ translate: `${at * 100}%` }}
    className="pointer-events-none absolute bottom-1 left-0 grid w-1/3 place-items-center transition-[translate] duration-350 ease-[cubic-bezier(0.3,1.3,0.5,1)] motion-reduce:transition-none"
  >
    <span className="size-1.5 rounded-full bg-current" />
  </span>
);
