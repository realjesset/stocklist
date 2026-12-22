/** What the page hands to each prototype. */
export interface OnboardingProps {
  /** Leaves for the get-started page. For the first step's way back. */
  onBack: () => void;
  /** Finishes the flow. An empty list means the person skipped it. */
  onDone: (symbols: string[]) => void;
}
