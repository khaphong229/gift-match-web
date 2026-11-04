type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

const sizeMap: Record<AvatarSize, { sizeClasses: string; textClasses: string }> = {
  sm: { sizeClasses: 'w-7 h-7', textClasses: 'text-[10px]' },
  md: { sizeClasses: 'w-10 h-10', textClasses: 'text-xs' },
  lg: { sizeClasses: 'w-14 h-14', textClasses: 'text-base' },
  xl: { sizeClasses: 'w-22 h-22', textClasses: 'text-2xl' },
};

// Avatar badge displaying user or recipient initials with custom or preset colors. / export const
export const InitialsAvatar = (props: {
  initials: string;
  size?: AvatarSize;
  bgColor?: string;
  textColor?: string;
  className?: string;
  alt?: string;
}) => {
  const size = props.size ?? 'md';
  const conf = sizeMap[size];
  const bg = props.bgColor ?? '#4F5BD5';
  const text = props.textColor ?? '#FFFFFF';

  return (
    <div
      aria-label={props.alt ?? props.initials}
      style={{ backgroundColor: bg, color: text }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-[#DAD6CE] font-sans font-bold select-none ${
        conf.sizeClasses
      } ${conf.textClasses} ${props.className ?? ''}`}
    >
      {props.initials.toUpperCase().slice(0, 3)}
    </div>
  );
};
