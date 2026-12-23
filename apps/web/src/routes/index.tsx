import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { cn } from "cn";

import { PhoneFrame } from "@/components/phone-frame";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/**
 * First screen for someone new. On a phone it is the name and one button. From `lg` up the
 * same content sits in a card on the left, beside a phone that previews the app itself.
 *
 * On a window larger than a laptop's it all grows with the window (`data-scale-with-window` in
 * styles.css), so that it stays one picture on a big monitor and with the browser zoomed out.
 *
 * Both backgrounds are this page's own, not the app's: the glow in the classic skin and the
 * turning flower in the orbit one. The pages behind "Get started" get neither.
 */
const GetStarted = () => (
  <>
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 hidden overflow-hidden orbit:block"
    >
      <svg
        viewBox="0 0 24 24"
        className="absolute -right-[18vmax] -bottom-[24vmax] size-[78vmax] animate-spin fill-[#ff8a5c] [animation-duration:90s] motion-reduce:animate-none dark:fill-[#8f3d1c]"
      >
        <path d="M12 1.5a3.4 3.4 0 0 1 5.3 2.2 3.4 3.4 0 0 1 3 5 3.4 3.4 0 0 1 0 6.6 3.4 3.4 0 0 1-3 5 3.4 3.4 0 0 1-5.3 2.2 3.4 3.4 0 0 1-5.3-2.2 3.4 3.4 0 0 1-3-5 3.4 3.4 0 0 1 0-6.6 3.4 3.4 0 0 1 3-5A3.4 3.4 0 0 1 12 1.5z" />
      </svg>
    </div>
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(64rem_40rem_at_92%_112%,var(--accent),transparent_70%)] orbit:hidden"
    />
    {/* Below `lg` the bottom padding is deeper than the switcher is tall, so that on a short
        screen the page can be scrolled until the button is clear of it. */}
    <main
      data-scale-with-window=""
      className="mx-auto grid min-h-svh w-full max-w-6xl items-center gap-16 px-6 py-12 max-lg:pb-24 lg:grid-cols-[minmax(0,1fr)_auto] lg:px-12"
    >
      <Card className="mx-auto w-full max-w-sm max-lg:overflow-visible max-lg:border-0! max-lg:bg-transparent max-lg:ring-0 lg:mx-0 lg:max-w-md lg:shadow-xl lg:[--card-spacing:--spacing(10)]">
        <CardContent className="flex flex-col items-center gap-8 text-center lg:items-start lg:text-left">
          <div className="flex flex-col gap-3">
            <h1 className="font-heading text-[min(3rem,12.5vw)] leading-none font-semibold tracking-tight orbit:font-extrabold">
              Stocklist
            </h1>
            <p className="text-lg text-balance text-muted-foreground">
              Build a watchlist and follow the markets you care about.
            </p>
          </div>
          {/* The switcher's tutorial scrolls the page to keep its note off it. */}
          <Link
            data-keep-clear=""
            // Not on intent: a tap gives no warning, and would wait for the next page's code.
            preload="viewport"
            to="/getting-started/$step"
            params={{ step: "categories" }}
            className={cn(
              buttonVariants({ size: "lg" }),
              "w-full lg:w-auto lg:min-w-45"
            )}
          >
            Get started
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              strokeWidth={2}
              data-icon="inline-end"
            />
          </Link>
        </CardContent>
      </Card>
      {/* Blank until there is a screen of the app to show in it.
          On a window too narrow to leave room beside it for the switcher, it stops above it. */}
      <PhoneFrame
        label="Preview of Stocklist on a phone"
        className="hidden h-[min(44rem,calc(100svh-10rem))] lg:block min-[82rem]:h-[min(44rem,calc(100svh-6rem))]"
      />
    </main>
    <ThemeSwitcher />
  </>
);

export const Route = createFileRoute("/")({
  component: GetStarted,
});
