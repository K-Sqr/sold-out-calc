export type ConversionOption = "conservative" | "realistic" | "strong" | "custom";

export interface CalculatorInputs {
  revenueGoal: number;
  averageOrderValue: number;
  emailList: number;
  smsList: number;
  igBroadcast: number;
  waitlistVip: number;
  otherDirect: number;
  followerCount: number;
  daysUntilLaunch: number;
  conversionOption: ConversionOption;
  customConversion: number;
}

export interface CalculatorResults {
  totalWarmReach: number;
  conversionRate: number;
  /** Buyers (orders) needed to hit the revenue goal. The headline number. */
  requiredOrders: number;
  /** Warm list size needed to produce requiredOrders at the chosen conversion rate. */
  requiredWarmList: number;
  /** Warm list size needed at each end of the warm conversion range. */
  warmListRange: { low: number; high: number };
  /** Followers needed if buyers came from posting alone, at each end of the social range. */
  socialFollowersRange: { low: number; high: number };
  /** Buyers the user's followers might produce from posting alone. */
  socialBuyersRange: { low: number; high: number };
  soldOutGap: number;
  projectedOrders: number;
  projectedRevenue: number;
  dailySignupTarget: number;
  coverageRatio: number;
  warmAudienceRatio: number;
  hasFollowers: boolean;
  isValid: boolean;
}

export type ConfidenceLevel = "strong" | "close" | "at-risk" | "high-risk";

export interface ConfidenceBadgeData {
  level: ConfidenceLevel;
  label: string;
  message: string;
}
