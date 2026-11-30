type Props = { name: string; size?: 'inline' | 'md' | 'lg' | 'xl' };

const SIZES = { inline: 'var(--code-size)', md: '18px', lg: '28px', xl: 'clamp(24px, 6.4vw, 56px)' } as const;

const KEEP = 24;

export function PodAddress({ name, size = 'md' }: Props) {
  const inline = size === 'inline';
  return (
    <span
      data-address=""
      style={{
        fontFamily: 'var(--mono)',
        fontFeatureSettings: 'var(--mono-features)',
        fontWeight: 500,
        fontSize: SIZES[size],
        lineHeight: inline ? 'inherit' : 1.3,
        overflowWrap: 'anywhere',
        ...(inline && name.length + '.podu.dev'.length <= KEEP ? { whiteSpace: 'nowrap' as const } : {}),
      }}
    >
      <span style={{ color: 'var(--pea-text)' }}>{name}</span>
      <span style={{ color: 'var(--muted)' }}>.podu.dev</span>
    </span>
  );
}
