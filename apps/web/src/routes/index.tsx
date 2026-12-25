import { createFileRoute } from "@tanstack/react-router";

import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { ClassicHome } from "@/features/home/classic";
import { OrbitHome } from "@/features/home/orbit";
import { useAppliedTheme } from "@/lib/theme/store";

/** The first page, in the design of the skin that is on. */
const GetStarted = () => (
  <>
    {useAppliedTheme().skin === "orbit" ? <OrbitHome /> : <ClassicHome />}
    <ThemeSwitcher />
  </>
);

export const Route = createFileRoute("/")({
  component: GetStarted,
});
