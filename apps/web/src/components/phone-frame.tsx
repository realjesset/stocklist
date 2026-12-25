import {
  BatteryFullIcon,
  CellularNetworkIcon,
  Wifi01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import type { ReactNode } from "react";

interface PhoneFrameProps {
  /** Behind all of the screen, its clock too. */
  backdrop?: ReactNode;
  /** The app screen shown inside the phone. */
  children?: ReactNode;
  className?: string;
  /** What the phone shows, for people who cannot see it. */
  label: string;
}

/**
 * A phone, drawn in CSS, that shows the app the way it looks on a handset. Its height comes
 * from `className`; the width follows from the aspect ratio. The frame looks the same in
 * both skins.
 * With nothing on its screen it is decoration, and is kept from screen readers.
 */
const PhoneFrame = ({
  backdrop,
  children,
  className,
  label,
}: PhoneFrameProps) => (
  <figure
    aria-label={label}
    aria-hidden={
      children === undefined || children === null || children === false
        ? true
        : undefined
    }
    className={cn("relative aspect-[393/852]", className)}
  >
    <span
      aria-hidden="true"
      className="absolute top-[17%] -left-0.75 h-[4%] w-1 rounded-l-sm bg-device"
    />
    <span
      aria-hidden="true"
      className="absolute top-[25%] -left-0.75 h-[8%] w-1 rounded-l-sm bg-device"
    />
    <span
      aria-hidden="true"
      className="absolute top-[28%] -right-0.75 h-[12%] w-1 rounded-r-sm bg-device"
    />
    <div className="relative size-full rounded-[13%/6%] bg-device p-[3%] shadow-2xl ring-1 ring-foreground/15">
      <div className="@container relative isolate flex size-full flex-col overflow-clip rounded-[11%/5%] bg-background text-foreground">
        {backdrop}
        {/* Sized by the screen's width, like the cutout beside it: 14px text and 16px icons
            on the full-size phone, and smaller with it on a short window. */}
        <div
          aria-hidden="true"
          className="flex h-[6.5%] shrink-0 items-end justify-between px-[9%] text-[4.6cqi] leading-[1.4] font-semibold"
        >
          <span>9:41</span>
          <span className="flex items-center gap-[1.3cqi]">
            <HugeiconsIcon
              icon={CellularNetworkIcon}
              className="size-[5.2cqi]"
            />
            <HugeiconsIcon icon={Wifi01Icon} className="size-[5.2cqi]" />
            <HugeiconsIcon icon={BatteryFullIcon} className="size-[6.5cqi]" />
          </span>
        </div>
        <span
          aria-hidden="true"
          className="absolute top-[1.6%] left-1/2 h-[3.6%] w-[30%] -translate-x-1/2 rounded-full bg-device"
        />
        <div className="relative min-h-0 flex-1">{children}</div>
        <span
          aria-hidden="true"
          className="mx-auto mb-[2.5%] h-1 w-[36%] shrink-0 rounded-full bg-foreground/30"
        />
      </div>
    </div>
  </figure>
);

export { PhoneFrame };
