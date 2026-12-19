import type { CalculatorInputs } from "../types";
import { LaunchDateField } from "./LaunchDateField";
import { Section } from "./Section";

interface Props {
  inputs: CalculatorInputs;
  update: (patch: Partial<CalculatorInputs>) => void;
}

export function TimelineSection({ inputs, update }: Props) {
  return (
    <Section step="Step 04" title="Your launch window" id="timeline">
      <LaunchDateField
        label="How many days until launch?"
        days={inputs.daysUntilLaunch}
        onChange={(n) => update({ daysUntilLaunch: n })}
        placeholder="14"
        helper="Type a number or pick your launch day. Used to calculate your daily warm-buyer target."
      />
    </Section>
  );
}
