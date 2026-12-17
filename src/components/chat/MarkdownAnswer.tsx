import { Fragment, useMemo, type ReactNode } from 'react'
import {
  parseInlineTokens,
  parseMarkdownBlocks,
  type InlineToken,
  type MarkdownBlock,
  type MarkdownListItem,
  type TableAlign,
} from '../../lib/markdown'

interface MarkdownAnswerProps {
  content: string
  compact?: boolean
  isStreaming?: boolean
  className?: string
}

type ColumnKind = 'primary' | 'price' | 'rating' | 'metric' | 'text'

const PRICE_HEADER_RE = /\b(price|cost|msrp|budget|usd)\b/i
const RATING_HEADER_RE = /\b(rating|score|stars)\b/i
const METRIC_HEADER_RE = /\b(ram|memory|storage|ssd|hdd|weight|battery|watt|power|capacity|hz|refresh)\b/i
const PRICE_VALUE_RE =
  /^\s*(?:\*\*|__)?\s*(?:~|≈|from\s+)?\$[\d,]+(?:\.\d+)?(?:\s*[-–]\s*\$[\d,]+(?:\.\d+)?)?\s*(?:\*\*|__)?\s*$/i
const RATING_VALUE_RE = /^\s*(?:\*\*|__)?\s*\d(?:\.\d+)?\s*\/\s*5(?:\s*★)?\s*(?:\*\*|__)?\s*$/i

function renderInline(tokens: InlineToken[], keyPrefix: string): ReactNode[] {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`
    switch (token.type) {
      case 'text':
        return <Fragment key={key}>{token.value}</Fragment>
      case 'br':
        return <br key={key} />
      case 'code':
        return (
          <code
            key={key}
            className="rounded-md border border-[#E5E7EB]/80 bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-[0.84em] text-[#111315]"
          >
            {token.value}
          </code>
        )
      case 'bold':
        return (
          <strong key={key} className="font-semibold text-[#111315]">
            {renderInline(token.children, key)}
          </strong>
        )
      case 'italic':
        return (
          <em key={key} className="italic text-[#374151]">
            {renderInline(token.children, key)}
          </em>
        )
      case 'boldItalic':
        return (
          <strong key={key} className="font-semibold italic text-[#111315]">
            {renderInline(token.children, key)}
          </strong>
        )
      case 'strike':
        return (
          <del key={key} className="text-[#9CA3AF] line-through">
            {renderInline(token.children, key)}
          </del>
        )
      case 'link': {
        const isExternal = token.href.startsWith('http://') || token.href.startsWith('https://')
        return (
          <a
            key={key}
            href={token.href}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="font-medium text-[#111315] underline decoration-[#9CA3AF] underline-offset-2 transition-colors hover:decoration-[#111315]"
          >
            {renderInline(token.children, key)}
          </a>
        )
      }
    }
  })
}

function renderInlineText(text: string, keyPrefix: string): ReactNode {
  return renderInline(parseInlineTokens(text), keyPrefix)
}

function detectColumnMeta(headers: string[], rows: string[][]): Array<{
  kind: ColumnKind
  maxLen: number
}> {
  return headers.map((header, colIdx) => {
    const colCells = rows.map((row) => (row[colIdx] ?? '').trim()).filter(Boolean)
    const maxLen = colCells.reduce((acc, cell) => Math.max(acc, cell.length), header.length)

    if (PRICE_HEADER_RE.test(header)) {
      return { kind: 'price', maxLen }
    }
    if (RATING_HEADER_RE.test(header)) {
      return { kind: 'rating', maxLen }
    }
    if (colCells.length > 0) {
      const priceMatches = colCells.filter((c) => PRICE_VALUE_RE.test(c)).length
      if (priceMatches / colCells.length >= 0.5) {
        return { kind: 'price', maxLen }
      }
      const ratingMatches = colCells.filter((c) => RATING_VALUE_RE.test(c)).length
      if (ratingMatches / colCells.length >= 0.5) {
        return { kind: 'rating', maxLen }
      }
    }
    if (colIdx === 0) {
      return { kind: 'primary', maxLen }
    }
    if (METRIC_HEADER_RE.test(header) && maxLen <= 28) {
      return { kind: 'metric', maxLen }
    }
    return { kind: 'text', maxLen }
  })
}

function alignClass(align: TableAlign): string {
  if (align === 'right') return 'text-right'
  if (align === 'center') return 'text-center'
  return 'text-left'
}

function MarkdownTable({
  headers,
  alignments,
  rows,
  compact,
  blockKey,
}: {
  headers: string[]
  alignments: TableAlign[]
  rows: string[][]
  compact: boolean
  blockKey: string
}) {
  const columnMeta = detectColumnMeta(headers, rows)
  const cellPad = compact ? 'px-3 py-2.5' : 'px-4 py-3'
  const headerPad = compact ? 'px-3 py-2.5' : 'px-4 py-2.5'

  return (
    <div className="my-3 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_2px_rgba(17,19,21,0.03)]">
      <div className="overflow-x-auto">
        <table
          className={`w-full border-collapse ${
            compact ? 'text-[12.5px]' : 'text-[13.5px]'
          }`}
        >
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#FAFAFB]">
              {headers.map((header, colIdx) => {
                const align = alignments[colIdx] ?? 'left'
                return (
                  <th
                    key={`${blockKey}-th-${colIdx}`}
                    scope="col"
                    className={`${headerPad} ${alignClass(align)} font-display text-[11px] font-semibold tracking-wider whitespace-nowrap text-[#6B7280] uppercase`}
                  >
                    {renderInlineText(header, `${blockKey}-h-${colIdx}`)}
                  </th>
                )
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#F0F1F3]">
            {rows.map((row, rowIdx) => (
              <tr
                key={`${blockKey}-tr-${rowIdx}`}
                className="transition-colors duration-100 hover:bg-[#FAFAFB]"
              >
                {headers.map((_, colIdx) => {
                  const cell = row[colIdx] ?? ''
                  const meta = columnMeta[colIdx]
                  const align = alignments[colIdx] ?? 'left'

                  let cellClasses = 'text-[#374151] leading-relaxed'
                  if (meta.kind === 'primary') {
                    cellClasses = compact
                      ? 'min-w-[135px] font-medium leading-snug text-[#111315]'
                      : 'min-w-[170px] font-medium leading-snug text-[#111315]'
                  } else if (meta.kind === 'price') {
                    cellClasses =
                      'font-mono font-semibold whitespace-nowrap text-[#111315] tabular-nums'
                  } else if (meta.kind === 'rating') {
                    cellClasses =
                      'font-mono font-medium whitespace-nowrap text-[#111315] tabular-nums'
                  } else if (meta.kind === 'metric') {
                    cellClasses =
                      'font-mono text-[0.92em] whitespace-nowrap text-[#1F2937] tabular-nums'
                  } else if (meta.maxLen > 45) {
                    cellClasses = compact
                      ? 'min-w-[190px] leading-relaxed text-[#374151]'
                      : 'min-w-[230px] leading-relaxed text-[#374151]'
                  }

                  return (
                    <td
                      key={`${blockKey}-td-${rowIdx}-${colIdx}`}
                      className={`${cellPad} ${alignClass(align)} align-top ${cellClasses}`}
                    >
                      {cell ? (
                        renderInlineText(cell, `${blockKey}-c-${rowIdx}-${colIdx}`)
                      ) : (
                        <span className="text-[#9CA3AF]">—</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function renderListItems(
  items: MarkdownListItem[],
  ordered: boolean,
  start: number,
  keyPrefix: string
) {
  return items.map((item, idx) => {
    const itemKey = `${keyPrefix}-li-${idx}`
    return (
      <li key={itemKey} className="flex items-start gap-2.5">
        {ordered ? (
          <span className="mt-[2px] min-w-[1.25rem] shrink-0 font-mono text-xs font-semibold text-[#6B7280] tabular-nums">
            {start + idx}.
          </span>
        ) : (
          <span
            aria-hidden="true"
            className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#111315]/45"
          />
        )}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="leading-relaxed">
            {renderInlineText(item.text, `${itemKey}-t`)}
          </div>
          {item.children.length > 0 &&
            (item.childrenOrdered ? (
              <ol className="space-y-1 pt-0.5">
                {renderListItems(item.children, true, 1, `${itemKey}-sub`)}
              </ol>
            ) : (
              <ul className="space-y-1 pt-0.5">
                {renderListItems(item.children, false, 1, `${itemKey}-sub`)}
              </ul>
            ))}
        </div>
      </li>
    )
  })
}

function renderBlock(block: MarkdownBlock, idx: number, compact: boolean): ReactNode {
  const blockKey = `blk-${idx}`

  switch (block.type) {
    case 'heading': {
      const headingStyles: Record<1 | 2 | 3 | 4, string> = {
        1: compact
          ? 'pt-2 font-display text-[16px] font-semibold tracking-tight text-[#111315]'
          : 'pt-2.5 font-display text-[18px] font-semibold tracking-tight text-[#111315]',
        2: compact
          ? 'pt-2 font-display text-[15px] font-semibold tracking-tight text-[#111315]'
          : 'pt-2 font-display text-[16.5px] font-semibold tracking-tight text-[#111315]',
        3: compact
          ? 'pt-1.5 font-display text-[14px] font-semibold tracking-tight text-[#111315]'
          : 'pt-1.5 font-display text-[15px] font-semibold tracking-tight text-[#111315]',
        4: 'pt-1 text-[14px] font-semibold text-[#111315]',
      }
      const Tag = (`h${Math.min(block.level + 1, 5)}` as 'h2' | 'h3' | 'h4' | 'h5')
      return (
        <Tag key={blockKey} className={headingStyles[block.level]}>
          {renderInlineText(block.text, blockKey)}
        </Tag>
      )
    }

    case 'table':
      return (
        <MarkdownTable
          key={blockKey}
          headers={block.headers}
          alignments={block.alignments}
          rows={block.rows}
          compact={compact}
          blockKey={blockKey}
        />
      )

    case 'list':
      return block.ordered ? (
        <ol key={blockKey} start={block.start} className="space-y-1.5 pl-0.5">
          {renderListItems(block.items, true, block.start, blockKey)}
        </ol>
      ) : (
        <ul key={blockKey} className="space-y-1.5 pl-0.5">
          {renderListItems(block.items, false, 1, blockKey)}
        </ul>
      )

    case 'blockquote':
      return (
        <blockquote
          key={blockKey}
          className="rounded-r-xl border-l-2 border-[#111315]/25 bg-[#FAFAFB] px-4 py-2.5 text-[0.94em] leading-relaxed text-[#374151]"
        >
          {block.lines.map((line, lineIdx) => (
            <Fragment key={`${blockKey}-q-${lineIdx}`}>
              {lineIdx > 0 && <br />}
              {renderInlineText(line, `${blockKey}-q-${lineIdx}`)}
            </Fragment>
          ))}
        </blockquote>
      )

    case 'code':
      return (
        <div
          key={blockKey}
          className="my-2.5 overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#FAFAFB]"
        >
          {block.language && (
            <div className="border-b border-[#E5E7EB] px-3.5 py-1.5 font-mono text-[10.5px] font-medium tracking-wide text-[#6B7280] uppercase">
              {block.language}
            </div>
          )}
          <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-[#111315]">
            <code>{block.code}</code>
          </pre>
        </div>
      )

    case 'hr':
      return <hr key={blockKey} className="my-3 border-t border-[#E5E7EB]" />

    case 'paragraph':
      return (
        <p key={blockKey} className="leading-relaxed">
          {block.lines.map((line, lineIdx) => (
            <Fragment key={`${blockKey}-p-${lineIdx}`}>
              {lineIdx > 0 && <br />}
              {renderInlineText(line, `${blockKey}-p-${lineIdx}`)}
            </Fragment>
          ))}
        </p>
      )
  }
}

export function MarkdownAnswer({
  content,
  compact = false,
  isStreaming = false,
  className = '',
}: MarkdownAnswerProps) {
  const blocks = useMemo(() => parseMarkdownBlocks(content), [content])

  return (
    <div
      className={`space-y-2.5 leading-relaxed text-[#1F2937] ${
        compact ? 'text-[14px]' : 'text-[15px]'
      } ${className}`}
    >
      {blocks.map((block, idx) => renderBlock(block, idx, compact))}
      {isStreaming && (
        <span
          aria-hidden="true"
          className="inline-block h-4 w-1.5 animate-pulse rounded-xs bg-[#111315] align-middle"
        />
      )}
    </div>
  )
}
