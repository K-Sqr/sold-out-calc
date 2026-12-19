import { motion } from "framer-motion";
import type { CalculatorInputs, CalculatorResults } from "../types";
import {
  SOCIAL_CONVERSION_RANGE,
  WARM_CONVERSION_RANGE,
  formatNumber,
} from "../lib/calculations";

interface Props {
  inputs: CalculatorInputs;
  results: CalculatorResults;
}

/**
 * Side-by-side: the same buyers, reached through a Warm Engine (a list you
 * message directly) versus Socials (posting and hoping the algorithm shows it).
 */
export function EngineComparison({ inputs, results }: Props) {
  const buyers = results.requiredOrders;
  const buyerWord = buyers === 1 ? "buyer" : "buyers";
  const followers = inputs.followerCount;
  const social = results.socialBuyersRange;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.15, ease: [0.22, 0.61, 0.36, 1] }}
      className="mt-6"
    >
      <div className="text-[11px] uppercase tracking-[0.22em] text-ink-400 font-medium">
        Same {formatNumber(buyers)} {buyerWord}, two ways to get them
      </div>
      <h3 className="mt-2 font-serif text-2xl sm:text-[28px] text-ink-900 tracking-tightish">
        Warm Engine vs Socials
      </h3>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative rounded-2xl border border-ink-900 bg-white p-5 sm:p-6 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-ink-900">Warm Engine</p>
            <span className="text-[11px] uppercase tracking-[0.16em] text-success font-medium">
              Predictable
            </span>
          </div>
          <p className="mt-1 text-[12.5px] text-ink-400 leading-snug">
            Email, SMS, broadcast and waitlist. You message them directly, on
            your schedule.
          </p>

          <p className="mt-5 text-[11px] uppercase tracking-[0.18em] text-ink-400 font-medium">
            Conversion
          </p>
          <p className="mt-1 font-serif text-2xl text-ink-900 leading-none">
            {WARM_CONVERSION_RANGE.low}–{WARM_CONVERSION_RANGE.high}%
          </p>

          <p className="mt-5 text-[11px] uppercase tracking-[0.18em] text-ink-400 font-medium">
            People needed
          </p>
          <p className="mt-1 font-serif text-3xl text-ink-900 leading-none">
            {formatNumber(results.warmListRange.low)}–
            {formatNumber(results.warmListRange.high)}
          </p>
          <p className="mt-1 text-[12.5px] text-ink-400">on your list</p>

          <p className="mt-5 text-[13.5px] text-ink-800 leading-relaxed">
            At your {results.conversionRate}%:{" "}
            <span className="font-medium text-ink-900">
              {formatNumber(results.requiredWarmList)} people
            </span>
            . A number you can plan toward, day by day.
          </p>
        </div>

        <div className="relative rounded-2xl border border-dashed border-ink-200 bg-cream-100/60 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-ink-900">Socials</p>
            <span className="text-[11px] uppercase tracking-[0.16em] text-accent font-medium">
              A gamble
            </span>
          </div>
          <p className="mt-1 text-[12.5px] text-ink-400 leading-snug">
            Posting and hoping. The algorithm decides who sees each post, and
            it changes week to week.
          </p>

          <p className="mt-5 text-[11px] uppercase tracking-[0.18em] text-ink-400 font-medium">
            Conversion
          </p>
          <p className="mt-1 font-serif text-2xl text-ink-900 leading-none">
            ~{SOCIAL_CONVERSION_RANGE.low}–{SOCIAL_CONVERSION_RANGE.high}%
            <span className="ml-2 font-sans text-[12.5px] text-ink-400">
              of followers, if they see it
            </span>
          </p>

          <p className="mt-5 text-[11px] uppercase tracking-[0.18em] text-ink-400 font-medium">
            People needed
          </p>
          <p className="mt-1 font-serif text-3xl text-ink-900 leading-none">
            {formatNumber(results.socialFollowersRange.low)}–
            {formatNumber(results.socialFollowersRange.high)}
          </p>
          <p className="mt-1 text-[12.5px] text-ink-400">followers</p>

          <p className="mt-5 text-[13.5px] text-ink-800 leading-relaxed">
            {results.hasFollowers ? (
              <>
                Your {formatNumber(followers)} followers might bring{" "}
                <span className="font-medium text-ink-900">
                  {formatNumber(social.low)}–{formatNumber(social.high)} buyers
                </span>
                , with no way to know which end you'll land on.
              </>
            ) : (
              <>No fixed rate, so no number you can plan toward.</>
            )}
          </p>
        </div>
      </div>

      <p className="mt-3 text-[12px] text-ink-400 leading-relaxed">
        The Socials range is illustrative. Posting has no reliable conversion
        rate, which is the point.
      </p>
    </motion.div>
  );
}
