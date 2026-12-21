import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  BACKDROP_CHOICES,
  isBackdropId,
  setBackdrop,
  useBackdrop,
} from "@/lib/theme/backdrops/choice";

/**
 * Prototype control, above the theme switcher and only in the pixel theme: picks which
 * backdrop shows, so the candidates can be compared on the page. It goes once one of them is
 * chosen.
 */
const BackdropPicker = () => {
  const backdrop = useBackdrop();

  return (
    <div className="fixed right-4 bottom-20 z-50 hidden dither:block">
      <ToggleGroup
        aria-label="Backdrop of the pixel theme"
        value={[backdrop]}
        onValueChange={(pressed) => {
          // Tapping the one that is on leaves nothing pressed; the choice stays as it is.
          const picked = pressed.find(isBackdropId);
          if (picked) {
            setBackdrop(picked);
          }
        }}
        variant="outline"
        size="sm"
        spacing={0}
        className="bg-card shadow-lg"
      >
        {BACKDROP_CHOICES.map(({ id, label }) => (
          <ToggleGroupItem
            key={id}
            value={id}
            className="aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
};

export { BackdropPicker };
