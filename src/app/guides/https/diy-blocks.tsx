import { Fragment } from 'react';
import { CodeToken } from '@/components/code-token';
import { CopyButton } from '@/components/copy-button';
import { EmailOff } from '@/components/email';
import { Text } from '@/components/rich';
import { ScrollBox } from '@/components/scroll-box';
import { DIY_COPY, type DiyBlock, type DiySection } from '@/content-www/https-diy';
import type { MdParts } from '@/lib/inline-md';
import { GuideCode, GuideRich } from '../guide-rich';
import s from '../guides.module.css';

/** An address in inline code ("email=you@example.com"): kept away from the host's email rewriting, as in running text. */
const HAS_EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}/;

/** Guide text with bold and emphasis: the rest as GuideRich (inline code that keeps its words together, links, addresses). */
export function DiyRich({ parts }: { parts: MdParts }) {
  return parts.map((part, i) => {
    switch (part.kind) {
      case 'strong':
        return (
          <strong key={i}>
            <Text text={part.text} />
          </strong>
        );
      case 'em':
        return (
          <em key={i}>
            <Text text={part.text} />
          </em>
        );
      case 'code':
        return HAS_EMAIL.test(part.text) ? (
          <EmailOff key={i}>
            <GuideCode text={part.text} />
          </EmailOff>
        ) : (
          <GuideCode key={i} text={part.text} />
        );
      default:
        return <GuideRich key={i} parts={[part]} />;
    }
  });
}

/**
 * A command or file on a night panel, as the record blocks: long lines wrap at CodeToken's break hints with a hanging
 * indent (indentation kept), so nothing scrolls sideways, and the Copy button copies the text exactly as written.
 */
function CodeBlock({ code, copy, id }: { code: string; copy: boolean; id: string }) {
  const lines = code.split('\n').map((line, i) => (
    <Fragment key={i}>
      {i > 0 && '\n'}
      <span className={s.codeLine}>
        <CodeToken text={line} />
      </span>
    </Fragment>
  ));
  return (
    <div className={s.codeBlock} data-code="">
      <pre className={s.codePre}>
        {/* An address in a command (-m you@example.com) is kept away from the host's email rewriting. */}
        <code id={id}>{HAS_EMAIL.test(code) ? <EmailOff>{lines}</EmailOff> : lines}</code>
      </pre>
      {copy && (
        <span className={s.codeCopy}>
          <CopyButton value={code} labels={DIY_COPY} targetId={id} compact />
        </span>
      )}
    </div>
  );
}

/** A table in a box that scrolls sideways on narrow screens; the caption (for screen readers) names the box. */
function DiyTable({ block, id }: { block: Extract<DiyBlock, { kind: 'table' }>; id: string }) {
  const captionId = `${id}-caption`;
  return (
    <ScrollBox className={s.tableBox} labelledBy={captionId}>
      <table className={s.table} data-cols={block.head.length}>
        <caption id={captionId} className="sr-only">
          {block.caption}
        </caption>
        <thead>
          <tr>
            {/* An empty head cell (over the row names) stays an empty cell, not a nameless column header. */}
            {block.head.map((h, i) =>
              h.length ? (
                <th key={i} scope="col">
                  <DiyRich parts={h} />
                </th>
              ) : (
                <td key={i} />
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, c) =>
                c === 0 ? (
                  <th key={c} scope="row">
                    <DiyRich parts={cell} />
                  </th>
                ) : (
                  <td key={c}>
                    <DiyRich parts={cell} />
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollBox>
  );
}

/** The blocks of a section in order. `idPrefix` keeps the ids of code and tables unique on the page. */
export function DiyBlocks({ blocks, idPrefix }: { blocks: readonly DiyBlock[]; idPrefix: string }) {
  return blocks.map((b, i) => {
    const id = `${idPrefix}-${i + 1}`;
    switch (b.kind) {
      case 'p':
        return (
          <p key={id} className={s.text}>
            <DiyRich parts={b.text} />
          </p>
        );
      case 'list': {
        const List = b.ordered ? 'ol' : 'ul';
        return (
          <List key={id} className={s.diyList}>
            {b.items.map((item, j) => (
              <li key={j}>
                <DiyRich parts={item} />
              </li>
            ))}
          </List>
        );
      }
      case 'block-list': {
        const List = b.ordered ? 'ol' : 'ul';
        return (
          <List key={id} className={s.diyList}>
            {b.items.map((item, j) => (
              <li key={j}>
                <DiyRich parts={item.text} />
                {item.blocks.length > 0 && (
                  <div className={s.itemBlocks}>
                    <DiyBlocks blocks={item.blocks} idPrefix={`${id}-${j + 1}`} />
                  </div>
                )}
              </li>
            ))}
          </List>
        );
      }
      case 'code':
        return <CodeBlock key={id} id={`${id}-code`} code={b.code} copy={b.copy !== false} />;
      case 'table':
        return <DiyTable key={id} id={id} block={b} />;
      case 'note':
        return (
          <aside key={id} className={s.note} aria-labelledby={`${id}-title`}>
            <p id={`${id}-title`} className={s.noteTitle}>
              <DiyRich parts={b.title} />
            </p>
            <DiyBlocks blocks={b.blocks} idPrefix={id} />
          </aside>
        );
      case 'h3':
        return (
          <h3 key={id} id={b.id} className={`${s.h3} ${s.diyH3}`}>
            {b.title}
          </h3>
        );
    }
  });
}

/** One section: its h2 (the table of contents links it) and its blocks. */
export function DiySectionView({ section }: { section: DiySection }) {
  return (
    <section aria-labelledby={section.id} className={s.section}>
      <h2 id={section.id} className={s.h2}>
        {section.title}
      </h2>
      <DiyBlocks blocks={section.blocks} idPrefix={section.id} />
    </section>
  );
}
