const VARIANT_CLASSES = {
  yellow: 'bg-neo-yellow text-black',
  purple: 'bg-neo-purple text-black',
  red: 'bg-neo-red text-white',
  blue: 'bg-neo-blue text-black',
  green: 'bg-neo-green text-black',
  pink: 'bg-neo-pink text-black',
  cream: 'bg-cream text-black',
  white: 'bg-white text-black',
  black: 'bg-black text-neo-yellow'
};

export default function NeoBadge({ variant = 'yellow', children, className = '' }) {
  const tone = VARIANT_CLASSES[variant] || VARIANT_CLASSES.yellow;
  return <span className={`neo-badge ${tone} ${className}`}>{children}</span>;
}
