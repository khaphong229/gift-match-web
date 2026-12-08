import type { SVGProps } from 'react';
import { AppIcon } from './AppIcon';
import { FeatureIcon } from './FeatureIcon';
import { GigiMascot } from './GigiMascot';

type IconAliasProps = {
  size?: number | string;
  className?: string;
  strokeWidth?: number;
} & Omit<SVGProps<SVGSVGElement>, 'name'>;

export const SearchIcon = (props: IconAliasProps) => (
  <AppIcon
    name="search"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const BellIcon = (props: IconAliasProps) => (
  <AppIcon
    name="bell"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const GiftIcon = (props: IconAliasProps) => (
  <AppIcon
    name="gift"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const CalendarIcon = (props: IconAliasProps) => (
  <AppIcon
    name="calendar"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const CoinIcon = (props: IconAliasProps) => (
  <AppIcon
    name="coin"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const UsersIcon = (props: IconAliasProps) => (
  <AppIcon
    name="users"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const UserIcon = (props: IconAliasProps) => (
  <AppIcon
    name="user"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const HeartIcon = (props: IconAliasProps) => (
  <AppIcon
    name="heart"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const CheckIcon = (props: IconAliasProps) => (
  <AppIcon
    name="check"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const CloseIcon = (props: IconAliasProps) => (
  <AppIcon name="x" size={props.size} className={props.className} strokeWidth={props.strokeWidth} />
);

export const ArrowLeftIcon = (props: IconAliasProps) => (
  <AppIcon
    name="arrow-left"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const ArrowRightIcon = (props: IconAliasProps) => (
  <AppIcon
    name="arrow-right"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const ChevronRightIcon = (props: IconAliasProps) => (
  <AppIcon
    name="chevron-right"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const ChevronDownIcon = (props: IconAliasProps) => (
  <AppIcon
    name="chevron-down"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const FilterIcon = (props: IconAliasProps) => (
  <AppIcon
    name="filter"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const StarIcon = (props: IconAliasProps) => (
  <AppIcon
    name="star"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const ShareIcon = (props: IconAliasProps) => (
  <AppIcon
    name="share"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const EditIcon = (props: IconAliasProps) => (
  <AppIcon
    name="edit"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const TrashIcon = (props: IconAliasProps) => (
  <AppIcon
    name="trash"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const MoreVerticalIcon = (props: IconAliasProps) => (
  <AppIcon
    name="more-vertical"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const PlusIcon = (props: IconAliasProps) => (
  <AppIcon
    name="plus"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const RefreshIcon = (props: IconAliasProps) => (
  <AppIcon
    name="refresh"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const SparkleIcon = (props: IconAliasProps) => (
  <AppIcon
    name="sparkle"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

export const SettingsIcon = (props: IconAliasProps) => (
  <AppIcon
    name="settings"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

// Reusable multi-color Gift Coin icon from the feature icon collection. / export const
export const GigiCoinIcon = (props: { size?: number | string; className?: string }) => (
  <FeatureIcon name="coin" size={props.size ?? 24} className={props.className} />
);

// Gigi brand mark logo. / export const
export const GigiMark = (props: { size?: number | string; className?: string }) => (
  <GigiMascot
    variant="mark"
    size={props.size ?? 34}
    className={props.className}
    alt="GiftMatch Mark"
  />
);
