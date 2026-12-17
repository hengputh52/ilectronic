export type TableAlign = 'left' | 'center' | 'right'

export interface MarkdownListItem {
  text: string
  children: MarkdownListItem[]
  childrenOrdered: boolean
}

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; text: string }
  | { type: 'paragraph'; lines: string[] }
  | {
      type: 'table'
      headers: string[]
      alignments: TableAlign[]
      rows: string[][]
    }
  | {
      type: 'list'
      ordered: boolean
      start: number
      items: MarkdownListItem[]
    }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'code'; language: string; code: string }
  | { type: 'hr' }

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'br' }
  | { type: 'code'; value: string }
  | { type: 'bold'; children: InlineToken[] }
  | { type: 'italic'; children: InlineToken[] }
  | { type: 'boldItalic'; children: InlineToken[] }
  | { type: 'strike'; children: InlineToken[] }
  | { type: 'link'; href: string; children: InlineToken[] }

const HEADING_RE = /^(#{1,4})\s+(.+?)\s*#*$/
const HR_RE = /^(?:[-*_]\s*){3,}$/
const UNORDERED_ITEM_RE = /^(\s*)[-*+•]\s+(.+)$/
const ORDERED_ITEM_RE = /^(\s*)(\d+)[.)]\s+(.+)$/
const FENCE_OPEN_RE = /^```([a-zA-Z0-9_+-]*)\s*$/
const FENCE_CLOSE_RE = /^```\s*$/
const BLOCKQUOTE_RE = /^>\s?(.*)$/

/**
 * Split a GFM table row into trimmed cell strings while respecting
 * escaped pipes (`\|`) and pipes inside inline code spans (`` `a | b` ``).
 */
export function splitTableCells(line: string): string[] {
  let trimmed = line.trim()
  if (trimmed.startsWith('|')) {
    trimmed = trimmed.slice(1)
  }
  if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) {
    trimmed = trimmed.slice(0, -1)
  }

  const cells: string[] = []
  let current = ''
  let inCode = false

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i]

    if (ch === '\\' && !inCode && i + 1 < trimmed.length && trimmed[i + 1] === '|') {
      current += '|'
      i++
      continue
    }

    if (ch === '`') {
      inCode = !inCode
      current += ch
      continue
    }

    if (ch === '|' && !inCode) {
      cells.push(current.trim())
      current = ''
      continue
    }

    current += ch
  }

  cells.push(current.trim())
  return cells
}

function hasUnescapedPipe(line: string): boolean {
  let inCode = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '\\' && !inCode && i + 1 < line.length && line[i + 1] === '|') {
      i++
      continue
    }
    if (ch === '`') {
      inCode = !inCode
      continue
    }
    if (ch === '|' && !inCode) {
      return true
    }
  }
  return false
}

export function parseTableSeparator(line: string): TableAlign[] | null {
  const trimmed = line.trim()
  if (!trimmed || !trimmed.includes('|') || !trimmed.includes('-')) {
    return null
  }

  const cells = splitTableCells(trimmed)
  if (cells.length === 0) return null

  const hasOuterPipes = trimmed.startsWith('|') && trimmed.endsWith('|')
  if (!hasOuterPipes && cells.length < 2) {
    return null
  }

  const alignments: TableAlign[] = []
  for (const cell of cells) {
    const c = cell.trim()
    if (!/^:?-{1,}:?$/.test(c)) {
      return null
    }
    if (c.startsWith(':') && c.endsWith(':')) {
      alignments.push('center')
    } else if (c.endsWith(':')) {
      alignments.push('right')
    } else {
      alignments.push('left')
    }
  }
  return alignments
}

function isPotentialTableRow(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed) return false
  if (HEADING_RE.test(trimmed) || FENCE_OPEN_RE.test(trimmed)) return false
  if (BLOCKQUOTE_RE.test(trimmed)) return false
  if (UNORDERED_ITEM_RE.test(line) || ORDERED_ITEM_RE.test(line)) return false
  return hasUnescapedPipe(trimmed)
}

function findNextNonBlankIndex(lines: string[], startIndex: number): number {
  let idx = startIndex
  while (idx < lines.length && lines[idx].trim() === '') {
    idx++
  }
  return idx
}

function matchTableStart(
  lines: string[],
  startIndex: number
): { headerCells: string[]; sepIndex: number; alignments: TableAlign[] } | null {
  const headerLine = lines[startIndex]
  if (!isPotentialTableRow(headerLine)) return null
  if (parseTableSeparator(headerLine) !== null) return null

  const headerCells = splitTableCells(headerLine)
  if (headerCells.length < 2 && !(headerLine.trim().startsWith('|') && headerLine.trim().endsWith('|'))) {
    return null
  }

  const sepIndex = findNextNonBlankIndex(lines, startIndex + 1)
  if (sepIndex >= lines.length) return null

  const alignments = parseTableSeparator(lines[sepIndex])
  if (!alignments) return null

  // Reject clearly mismatched column counts unless separator has at least 2 columns
  if (alignments.length !== headerCells.length && Math.abs(alignments.length - headerCells.length) > 1) {
    return null
  }

  return { headerCells, sepIndex, alignments }
}

function normalizeRowCells(cells: string[], colCount: number): string[] {
  if (cells.length === colCount) return cells
  if (cells.length < colCount) {
    return [...cells, ...Array<string>(colCount - cells.length).fill('')]
  }
  return [...cells.slice(0, colCount - 1), cells.slice(colCount - 1).join(' | ')]
}

function isBlockStart(lines: string[], index: number): boolean {
  const line = lines[index]
  const trimmed = line.trim()
  if (!trimmed) return false
  if (FENCE_OPEN_RE.test(trimmed)) return true
  if (HEADING_RE.test(trimmed)) return true
  if (matchTableStart(lines, index) !== null) return true
  if (HR_RE.test(trimmed)) return true
  if (BLOCKQUOTE_RE.test(trimmed)) return true
  if (UNORDERED_ITEM_RE.test(line) || ORDERED_ITEM_RE.test(line)) return true
  return false
}

/**
 * Parse GitHub-Flavored Markdown (including tables, even if an LLM accidentally
 * inserts blank lines between table rows) into structured blocks.
 */
export function parseMarkdownBlocks(rawContent: string): MarkdownBlock[] {
  const normalized = rawContent.replace(/\r\n?/g, '\n')
  const lines = normalized.split('\n')
  const blocks: MarkdownBlock[] = []

  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      i++
      continue
    }

    // 1. Fenced code block
    const fenceMatch = FENCE_OPEN_RE.exec(trimmed)
    if (fenceMatch) {
      const language = fenceMatch[1] ?? ''
      const codeLines: string[] = []
      i++
      while (i < lines.length && !FENCE_CLOSE_RE.test(lines[i].trim())) {
        codeLines.push(lines[i])
        i++
      }
      if (i < lines.length && FENCE_CLOSE_RE.test(lines[i].trim())) {
        i++
      }
      blocks.push({ type: 'code', language, code: codeLines.join('\n') })
      continue
    }

    // 2. Heading
    const headingMatch = HEADING_RE.exec(trimmed)
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length as 1 | 2 | 3 | 4,
        text: headingMatch[2].trim(),
      })
      i++
      continue
    }

    // 3. GFM Table (standard or blank-line-separated pipe rows)
    const tableStart = matchTableStart(lines, i)
    if (tableStart) {
      const colCount = tableStart.headerCells.length
      const headerUsesLeadingPipe = lines[i].trim().startsWith('|')
      const alignments: TableAlign[] = Array.from(
        { length: colCount },
        (_, idx) => tableStart.alignments[idx] ?? 'left'
      )
      const isRowForThisTable = (candidate: string): boolean => {
        if (!isPotentialTableRow(candidate)) return false
        const t = candidate.trim()
        if (t.startsWith('|')) return true
        const cellCount = splitTableCells(candidate).length
        return headerUsesLeadingPipe ? cellCount >= colCount : cellCount >= Math.max(2, colCount)
      }

      const rows: string[][] = []
      let j = tableStart.sepIndex + 1

      while (j < lines.length) {
        if (lines[j].trim() === '') {
          // Peek past blank lines: continue the table only if the next non-blank line
          // clearly looks like a pipe-table body row for THIS table (not prose or a new table).
          const nextIdx = findNextNonBlankIndex(lines, j + 1)
          const nextLine = nextIdx < lines.length ? lines[nextIdx] : ''
          if (
            nextIdx < lines.length &&
            isRowForThisTable(nextLine) &&
            parseTableSeparator(nextLine) === null &&
            matchTableStart(lines, nextIdx) === null
          ) {
            j = nextIdx
          } else {
            break
          }
        }

        if (!isRowForThisTable(lines[j])) {
          break
        }

        // Stop if a new table starts immediately
        if (matchTableStart(lines, j) !== null) {
          break
        }

        // Skip stray repeated separator lines inside body
        if (parseTableSeparator(lines[j]) !== null) {
          j++
          continue
        }

        const cells = splitTableCells(lines[j])
        rows.push(normalizeRowCells(cells, colCount))
        j++
      }

      blocks.push({
        type: 'table',
        headers: tableStart.headerCells,
        alignments,
        rows,
      })
      i = j
      continue
    }

    // 4. Horizontal rule
    if (HR_RE.test(trimmed)) {
      blocks.push({ type: 'hr' })
      i++
      continue
    }

    // 5. Blockquote
    if (BLOCKQUOTE_RE.test(trimmed)) {
      const quoteLines: string[] = []
      while (i < lines.length) {
        const qMatch = BLOCKQUOTE_RE.exec(lines[i].trim())
        if (!qMatch) break
        quoteLines.push(qMatch[1])
        i++
      }
      blocks.push({ type: 'blockquote', lines: quoteLines })
      continue
    }

    // 6. Ordered or unordered list (with 1 level of nested sub-items)
    const unorderedStart = UNORDERED_ITEM_RE.exec(line)
    const orderedStart = ORDERED_ITEM_RE.exec(line)
    if (unorderedStart || orderedStart) {
      const ordered = Boolean(orderedStart)
      const rootIndent = (orderedStart ? orderedStart[1] : unorderedStart![1]).length
      const startNum = orderedStart ? Math.max(1, Number.parseInt(orderedStart[2], 10) || 1) : 1
      const items: MarkdownListItem[] = []

      while (i < lines.length) {
        const curLine = lines[i]
        if (curLine.trim() === '') {
          // Keep the list together across a single blank line if the next non-blank line
          // continues a list item of the same kind (or a nested child item).
          const nextIdx = findNextNonBlankIndex(lines, i + 1)
          if (nextIdx >= lines.length) break
          const nextUnordered = UNORDERED_ITEM_RE.exec(lines[nextIdx])
          const nextOrdered = ORDERED_ITEM_RE.exec(lines[nextIdx])
          const nextIndent = nextOrdered
            ? nextOrdered[1].length
            : nextUnordered
              ? nextUnordered[1].length
              : -1
          const isChildContinuation = nextIndent >= rootIndent + 2 && (nextUnordered || nextOrdered)
          const isSameRootKind =
            nextIndent <= rootIndent + 1 &&
            ((ordered && Boolean(nextOrdered)) || (!ordered && Boolean(nextUnordered)))

          if (isChildContinuation || isSameRootKind) {
            i = nextIdx
            continue
          }
          break
        }

        const uMatch = UNORDERED_ITEM_RE.exec(curLine)
        const oMatch = ORDERED_ITEM_RE.exec(curLine)
        if (!uMatch && !oMatch) {
          // Handle indented continuation text belonging to the previous list item
          const leadingSpaces = curLine.length - curLine.trimStart().length
          if (leadingSpaces >= rootIndent + 2 && items.length > 0 && !isBlockStart(lines, i)) {
            const lastItem = items[items.length - 1]
            if (lastItem.children.length > 0) {
              const lastChild = lastItem.children[lastItem.children.length - 1]
              lastChild.text = `${lastChild.text} ${curLine.trim()}`
            } else {
              lastItem.text = `${lastItem.text} ${curLine.trim()}`
            }
            i++
            continue
          }
          break
        }

        const itemOrdered = Boolean(oMatch)
        const indent = (oMatch ? oMatch[1] : uMatch![1]).length
        const itemText = (oMatch ? oMatch[3] : uMatch![2]).trim()

        if (indent >= rootIndent + 2 && items.length > 0) {
          const parent = items[items.length - 1]
          if (parent.children.length === 0) {
            parent.childrenOrdered = itemOrdered
          }
          parent.children.push({
            text: itemText,
            children: [],
            childrenOrdered: false,
          })
          i++
          continue
        }

        // Different list kind at root level -> start a fresh list block
        if (itemOrdered !== ordered) {
          break
        }

        items.push({
          text: itemText,
          children: [],
          childrenOrdered: false,
        })
        i++
      }

      blocks.push({
        type: 'list',
        ordered,
        start: startNum,
        items,
      })
      continue
    }

    // 7. Paragraph (stops cleanly before any block start including tables)
    const paraLines: string[] = [line.trim()]
    i++
    while (i < lines.length) {
      if (lines[i].trim() === '') break
      if (isBlockStart(lines, i)) break
      paraLines.push(lines[i].trim())
      i++
    }
    blocks.push({ type: 'paragraph', lines: paraLines })
  }

  return blocks
}

function isSafeHref(href: string): boolean {
  const trimmed = href.trim()
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  )
}

const INLINE_PATTERN =
  /<br\s*\/?>|`([^`\n]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\*\*\*([^*\n]+?)\*\*\*|\*\*([^*\n]+?)\*\*|(?<![\w])__([^_\n]+?)__(?![\w])|~~([^~\n]+?)~~|\*(?!\s)([^*\n]+?)(?<!\s)\*|(?<![\w])_(?!\s)([^_\n]+?)(?<!\s)_(?![\w])/gi

/**
 * Tokenize inline Markdown formatting safely (bold, italic, strikethrough,
 * inline code, safe links, and `<br>` line breaks).
 */
export function parseInlineTokens(text: string): InlineToken[] {
  if (!text) return []

  const tokens: InlineToken[] = []
  let lastIndex = 0
  const regex = new RegExp(INLINE_PATTERN.source, INLINE_PATTERN.flags)

  let match: RegExpExecArray | null
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) })
    }

    const full = match[0]
    if (/^<br\s*\/?>$/i.test(full)) {
      tokens.push({ type: 'br' })
    } else if (match[1] !== undefined) {
      tokens.push({ type: 'code', value: match[1] })
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const label = match[2]
      const href = match[3]
      if (isSafeHref(href)) {
        tokens.push({
          type: 'link',
          href: href.trim(),
          children: parseInlineTokens(label),
        })
      } else {
        tokens.push({ type: 'text', value: label })
      }
    } else if (match[4] !== undefined) {
      tokens.push({ type: 'boldItalic', children: parseInlineTokens(match[4]) })
    } else if (match[5] !== undefined || match[6] !== undefined) {
      tokens.push({
        type: 'bold',
        children: parseInlineTokens(match[5] ?? match[6]),
      })
    } else if (match[7] !== undefined) {
      tokens.push({ type: 'strike', children: parseInlineTokens(match[7]) })
    } else if (match[8] !== undefined || match[9] !== undefined) {
      tokens.push({
        type: 'italic',
        children: parseInlineTokens(match[8] ?? match[9]),
      })
    }

    lastIndex = match.index + full.length
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) })
  }

  return tokens
}
