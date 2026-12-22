import type { OnboardingProps } from "../contract";

const AstraOnboarding = ({ onBack }: OnboardingProps) => (
  <main className="grid min-h-(--screen) place-items-center">
    <button type="button" onClick={onBack}>
      Being designed
    </button>
  </main>
);

export default AstraOnboarding;
