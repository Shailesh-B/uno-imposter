export const AVATAR_GRADIENTS = [
  'from-amber-400 to-orange-600',
  'from-rose-500 to-pink-600',
  'from-violet-500 to-indigo-600',
  'from-emerald-400 to-teal-600',
  'from-sky-400 to-blue-600',
  'from-fuchsia-500 to-purple-600',
  'from-lime-400 to-emerald-600',
  'from-red-500 to-rose-700',
];

interface PlayerAvatarProps {
  name: string;
  colorIndex: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  ring?: boolean;
}

export function PlayerAvatar({
  name,
  colorIndex,
  size = 'md',
  ring = false,
}: PlayerAvatarProps) {
  const gradient =
    AVATAR_GRADIENTS[Math.abs(colorIndex) % AVATAR_GRADIENTS.length];
  const initial = (name.trim()[0] || '?').toUpperCase();

  const sizeClasses = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-14 h-14 text-2xl',
  }[size];

  return (
    <div
      className={`rounded-full bg-gradient-to-br ${gradient} ${sizeClasses} flex items-center justify-center font-extrabold text-white shrink-0 shadow-md ${
        ring ? 'ring-2 ring-amber-400/80 ring-offset-2 ring-offset-[#090B12]' : ''
      }`}
    >
      {initial}
    </div>
  );
}
