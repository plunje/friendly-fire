// Spelersavatar: een portret uit frontend/src/avatars/, anders een anoniem silhouet.
import type { Avatar as AvatarSpec, Friends } from '../../../backend/src/types';

// Portret-avatars van de spelers: frontend/src/avatars/<speler-id>.(svg|png|webp|jpg).
// Heeft een speler zo'n bestand, dan toont Avatar dat; anders een anoniem donker silhouet.
const PORTRAITS: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../avatars/*.{svg,png,webp,jpg}', { eager: true, query: '?url', import: 'default' })
  ).map(([file, url]) => [file.replace(/^.*\/|\.\w+$/g, ''), url])
);

export type AvatarSize ='xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';

const SIZE_MAP: Record<AvatarSize, string> = {
  xs: 'w-8 h-8',
  sm: 'w-10 h-10',
  md: 'w-12 h-12',
  lg: 'w-20 h-20',
  xl: 'w-28 h-28',
  '2xl': 'w-36 h-36',
  '3xl': 'w-44 h-44 lg:w-52 lg:h-52'
};

// grotere "?" en rondere hoeken bij grote maten
const HIDDEN_TEXT: Record<AvatarSize, string> = {
  xs: 'text-sm',
  sm: 'text-base',
  md: 'text-xl',
  lg: 'text-3xl',
  xl: 'text-4xl',
  '2xl': 'text-5xl',
  '3xl': 'text-6xl lg:text-7xl'
};
const radius = (size: AvatarSize) => (size === 'xl' || size === '2xl' || size === '3xl' ? 'rounded-3xl' : 'rounded-2xl');

export function HiddenAvatar({ size = 'md', className = '' }: { size?: AvatarSize; className?: string }) {
  return (
    <div
      className={`${SIZE_MAP[size]} ${radius(size)} bg-[#1A1F2E] border border-white/15 flex items-center justify-center shrink-0 select-none ${className}`}
      aria-label="Verborgen speler"
    >
      <span className={`font-display font-bold text-[#F2C94C] ${HIDDEN_TEXT[size]}`}>?</span>
    </div>
  );
}

export function Avatar({
  avatar,
  name,
  id,
  size = 'md',
  className = ''
}: {
  avatar: AvatarSpec;
  name: string;
  id: string;
  size?: AvatarSize;
  className?: string;
}) {
  const portrait = PORTRAITS[id];
  return (
    <div
      className={`${SIZE_MAP[size]} ${radius(size)} overflow-hidden shrink-0 border border-white/15 shadow-sm select-none ${className}`}
      style={{ backgroundColor: portrait ? avatar.bgTone : '#161A24' }}
      aria-label={name}
    >
      {portrait ? (
        <img src={portrait} alt={`Avatar van ${name}`} className="w-full h-full block object-cover" draggable={false} />
      ) : (
        // Nog geen portret: anoniem donker silhouet (geen "?", dat is voor verborgen spelers)
        <svg viewBox="0 0 100 100" className="w-full h-full block" role="img" aria-label={`Nog geen avatar voor ${name}`}>
          <defs>
            <radialGradient id={`anon-${id}`} cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#anon-${id})`} />
          <g fill="#2B3142">
            <path d="M16 100 C18 79, 32 72, 50 72 C68 72, 82 79, 84 100 Z" />
            <rect x="42" y="58" width="16" height="18" rx="7" />
            <rect x="30" y="22" width="40" height="46" rx="20" />
          </g>
        </svg>
      )}
    </div>
  );
}

/** Avatar van een speler uit de friends-map van een view; verborgen als revealed false of de speler onbekend is */
export function Face({
  friends,
  id,
  size = 'md',
  revealed = true,
  className = ''
}: {
  friends: Friends;
  id: string | null;
  size?: AvatarSize;
  revealed?: boolean;
  className?: string;
}) {
  const f = id ? friends[id] : undefined;
  if (!revealed || !f || !id) return <HiddenAvatar size={size} className={className} />;
  return <Avatar avatar={f.avatar} name={f.name} id={id} size={size} className={className} />;
}
