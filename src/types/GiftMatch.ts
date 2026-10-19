/**
 * Identifier for the 12 functional modules defined in the GiftMatch FRS MVP.
 */
type GiftMatchModuleCode =
  | 'M00'
  | 'M01'
  | 'M02'
  | 'M03'
  | 'M04'
  | 'M05'
  | 'M06'
  | 'M07'
  | 'M08'
  | 'M09'
  | 'M10'
  | 'M11';

/**
 * Product pillar category in the GiftMatch ecosystem.
 */
export type GiftMatchPillar = 'Core' | 'Give' | 'Remind' | 'Discover' | 'Engagement';

/**
 * Release priority level defined in the FRS MVP plan.
 */
type GiftMatchPriority = 'P0' | 'P1';

/**
 * Metadata descriptor for a GiftMatch MVP module.
 */
export type GiftMatchModuleDescriptor = {
  code: GiftMatchModuleCode;
  pillar: GiftMatchPillar;
  priority: GiftMatchPriority;
  sprint: string;
  routePath: string;
};
