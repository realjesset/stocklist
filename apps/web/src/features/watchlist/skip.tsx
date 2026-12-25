import { cn } from "cn";

const focusOn = (id: string) => {
  const element = document.querySelector<HTMLElement>(`#${id}`);
  element?.focus();
  return element !== null;
};

/** Seen only with the keyboard: past what is between here and there. */
export const Skip = ({
  children,
  className,
  or,
  to,
}: {
  children: string;
  className: string;
  /** Where to go while the other is not there. */
  or?: string;
  to: string;
}) => (
  <button
    type="button"
    onClick={() => {
      if (!focusOn(to) && or !== undefined) {
        focusOn(or);
      }
    }}
    className={cn(
      "sr-only focus-visible:not-sr-only focus-visible:z-20 focus-visible:rounded-lg focus-visible:bg-foreground focus-visible:px-4 focus-visible:py-2 focus-visible:text-background",
      className
    )}
  >
    {children}
  </button>
);
