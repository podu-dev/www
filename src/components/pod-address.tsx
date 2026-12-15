type Props = { name: string; size?: 'inline' | 'md' | 'lg' | 'xl' };

/**
 * `inline`: an address in running text, at the size and weight of the inline code around it and the text's own line
 * height. Both read `--code-size` (globals.css: 0.92em of the text; the guides set 0.88em in guides.module.css).
 */
const SIZES = { inline: 'var(--code-size)', md: '18px', lg: '28px', xl: 'clamp(24px, 6.4vw, 56px)' } as const;

/** An address this long or shorter (the name plus ".podu.dev") fits any line, so it never breaks inside. */
const KEEP = 24;

/** A pod address, always monospace: the name in pea-text, `.podu.dev` muted (brand rule). */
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
