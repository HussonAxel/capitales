import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react'
import { ArrowDown, ArrowUp, Check, CornerDownLeft, Eye, Flame, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { sounds } from '../game/sounds'
import { inRegion, type Place } from '../data/places'
import { indexAnswers, matchText, normalize, search } from '../game/answers'
import type { Game, Settings } from '../game/quiz'
import { useAlignment } from './useAlignment'
import { DecryptedText, MaskedMatch } from './DecryptedText'

interface Props {
  place: Place
  deck: string[]
  alternative?: string
  settings: Settings
  inputRef: RefObject<HTMLInputElement | null>
  phase: Game['phase']
  wrongAttempt: number
  streak: number
  submit: (answer: string) => void
  resetError: () => void
}

export function AnswerField({
  place,
  deck,
  alternative,
  settings,
  phase,
  wrongAttempt,
  streak,
  inputRef,
  submit,
  resetError,
}: Props) {
  const { level, target, region } = settings
  const completed = phase !== 'typing'
  const easy = level === 'easy'
  const masked = level === 'hard'
  const reducedMotion = useReducedMotion()
  // Les brouillons restent en mémoire uniquement pendant la série.
  const drafts = useMemo(() => new Map<string, string>(), [deck, level])
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState<number | null>(null)
  const [overflow, setOverflow] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const board = useRef<HTMLDivElement>(null)
  const index = useMemo(() => indexAnswers(inRegion(region), target), [region, target])
  const matches = useMemo(
    () =>
      completed || level === 'expert' || (masked && !normalize(query)) ? [] : search(index, query),
    [completed, index, level, masked, query],
  )
  const count = matches.length
  const text = completed ? (alternative ?? place[target]) : query
  const { base, header, line, offset, band, sizes, gap, inputScale, compact, height } =
    useAlignment(board, matches, text, masked)
  const inputSize = completed ? base * inputScale : Math.max(16, base * inputScale)
  const name = target === 'country' ? 'pays' : count > 1 || !count ? 'capitales' : 'capitale'
  const canBrowse = easy && count > 0
  // « UK » doit valider le Royaume-Uni même si la liste ne propose que l’Ukraine.
  const alias = easy ? index.aliases.get(normalize(query)) : undefined
  const activeIndex = cursor ?? (alias ? matches.findIndex((item) => item.id === alias) : 0)
  const current = matches[activeIndex]
  const completion = current ?? matches[0]
  const hasRows = !completed && (easy || (masked && !!normalize(query)))
  const bandStyle: CSSProperties = {
    left: offset,
    width: band,
    height: Math.min(header + base * 0.34 + count * line + 8, height),
  }

  useLayoutEffect(() => {
    if (completed) drafts.delete(place.id)
    setQuery(drafts.get(place.id) ?? '')
    setCursor(null)
    resetError()
  }, [place, drafts, completed, resetError])

  useLayoutEffect(() => {
    if (!wrongAttempt) return
    inputRef.current?.select()
    if (reducedMotion) return
    const shake = board.current?.animate(
      { transform: [0, -7, 6, -4, 3, 0].map((x) => `translateX(${x}px)`) },
      { duration: 310, easing: 'ease-out' },
    )
    return () => shake?.cancel()
  }, [wrongAttempt, inputRef, reducedMotion])

  function scrolled() {
    const box = list.current
    setOverflow(!!box && box.scrollTop + box.clientHeight < box.scrollHeight - 2)
  }

  useLayoutEffect(() => {
    if (!list.current) return
    const resize = new ResizeObserver(scrolled)
    resize.observe(list.current)
    list.current.scrollTop = 0
    scrolled()
    return () => resize.disconnect()
  }, [query, count, line, hasRows, place])

  function edit(value: string) {
    setCursor(null)
    drafts.set(place.id, value)
    setQuery(value)
    resetError()
  }

  function go(delta: number) {
    const index =
      activeIndex < 0 ? (delta > 0 ? 0 : count - 1) : (activeIndex + delta + count) % count
    setCursor(index)
    sounds.select()
    const row = list.current?.children[index] as HTMLElement | undefined
    if (row && list.current) {
      const box = list.current
      const top = row.offsetTop
      if (top < box.scrollTop) box.scrollTop = top
      else if (top + 2 * line > box.scrollTop + box.clientHeight)
        box.scrollTop = top + 2 * line - box.clientHeight
    }
  }

  function confirm(answer?: string) {
    const value = answer ?? (canBrowse && current ? matchText(current) : query)
    if (!completed && !normalize(value)) {
      inputRef.current?.focus()
      return
    }
    submit(value)
    inputRef.current?.focus({ preventScroll: true })
  }

  return (
    <form
      className={`answers ${level === 'expert' ? 'solo' : ''}`}
      onSubmit={(event) => {
        event.preventDefault()
        confirm()
      }}
    >
      <div
        className={`lookup ${overflow && hasRows ? 'fades' : ''}`}
        ref={board}
        style={
          {
            fontSize: base,
            '--line': line + 'px',
            '--offset': offset + 'px',
            '--band': band + 'px',
          } as CSSProperties
        }
      >
        <div className="beam" style={bandStyle} />
        <div className={`entry ${compact ? 'compact' : ''}`} style={{ height: header }}>
          <input
            ref={inputRef}
            value={text}
            placeholder="Ta réponse"
            aria-label={target === 'country' ? 'Pays à trouver' : 'Capitale à trouver'}
            aria-describedby="question"
            role={easy && !completed ? 'combobox' : undefined}
            aria-autocomplete={easy && !completed ? 'list' : undefined}
            aria-expanded={easy && !completed ? !!count : undefined}
            aria-controls={easy && !completed ? 'answers' : undefined}
            aria-activedescendant={canBrowse && current ? `choice-${activeIndex}` : undefined}
            autoComplete="off"
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="none"
            inputMode="text"
            maxLength={70}
            enterKeyHint={completed ? 'next' : 'done'}
            readOnly={completed}
            className={completed && masked ? 'decoding' : band ? 'highlighted' : ''}
            style={{ paddingLeft: gap, fontSize: inputSize }}
            onChange={(e) => edit(e.target.value)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || (event.repeat && event.key === 'Enter')) {
                if (event.repeat && event.key === 'Enter') event.preventDefault()
                return
              }
              if (event.key === 'Enter' && completed) {
                event.preventDefault()
                confirm()
                return
              }
              if (event.key === 'Escape' && !completed) edit('')
              if (!canBrowse) return
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault()
                go(event.key === 'ArrowDown' ? 1 : -1)
              }
              if (
                event.key === 'Tab' &&
                !event.shiftKey &&
                query &&
                completion &&
                query !== matchText(completion)
              ) {
                event.preventDefault()
                edit(matchText(completion))
                sounds.select()
              }
            }}
          />
          {completed && masked && <DecryptedText key={text} text={text} fontSize={inputSize} />}
          {wrongAttempt ? (
            <span key={wrongAttempt} className="answer-meta incorrect" aria-hidden="true">
              <X size={18} /> Essai {wrongAttempt} <span>· Réessaie</span>
            </span>
          ) : hasRows ? (
            <span className="answer-meta" aria-live="polite">
              {count} {name}
            </span>
          ) : null}
          <button
            type="submit"
            className="submit-icon"
            aria-label={completed ? 'Continuer' : 'Valider la réponse'}
          >
            <CornerDownLeft size={23} />
          </button>
        </div>

        {masked && !normalize(query) && !completed && (
          <p className="masked-help">
            Écris quelques lettres pour voir les correspondances brouillées.
          </p>
        )}
        {hasRows && (
          <div
            className="choices"
            ref={list}
            id="answers"
            role={easy ? 'listbox' : 'list'}
            aria-label={easy ? 'Suggestions' : 'Correspondances brouillées'}
            onScroll={scrolled}
          >
            {matches.map((item, i) => {
              const { before, hit, after } = item
              const active = easy && i === activeIndex
              const size = sizes[i]
              return (
                <motion.div
                  key={item.id}
                  id={`choice-${i}`}
                  role={easy ? 'option' : 'listitem'}
                  aria-selected={easy ? active : undefined}
                  aria-label={
                    easy
                      ? matchText(item)
                      : `${before.length} caractères masqués, ${hit}, ${after.length} caractères masqués`
                  }
                  className={`choice ${active ? 'active' : ''}`}
                  layout={i < 16 ? 'position' : false}
                  initial={i < 16 ? { opacity: 0, y: 7 } : false}
                  animate={i < 16 ? { opacity: 1, y: 0 } : undefined}
                  transition={{ duration: 0.23, ease: [0.2, 0.75, 0.2, 1] }}
                  onPointerMove={
                    easy
                      ? (e) => {
                          if (e.pointerType === 'mouse' && (e.movementX || e.movementY))
                            setCursor(i)
                        }
                      : undefined
                  }
                  onMouseDown={easy ? (e) => e.preventDefault() : undefined}
                  onClick={easy ? () => confirm(matchText(item)) : undefined}
                >
                  {masked ? (
                    <MaskedMatch
                      key={query}
                      before={before.length}
                      hit={hit}
                      after={after.length}
                      size={size}
                    />
                  ) : (
                    <>
                      <span className="before" style={{ fontSize: size.before + 'em' }}>
                        {before}
                      </span>
                      <span className="hit" style={{ fontSize: size.hit + 'em' }}>
                        {hit}
                      </span>
                      <span className="after" style={{ fontSize: size.after + 'em' }}>
                        {after}
                      </span>
                    </>
                  )}
                  {active && <CornerDownLeft className="active-icon" size={23} />}
                </motion.div>
              )
            })}
            {!count && (
              <p className="empty">Aucune suggestion en français. Tu peux quand même valider.</p>
            )}
          </div>
        )}
        {completed && (
          <div className="feedback">
            <div>
              {phase === 'correct' ? (
                <>
                  <Check className="success-check" /> Bonne réponse !
                  {streak > 1 && (
                    <span className="streak">
                      <Flame size={18} />
                      {streak} de suite
                    </span>
                  )}
                </>
              ) : (
                <>
                  <Eye /> Réponse révélée
                </>
              )}
            </div>
            {phase === 'revealed' && place.note && <p>{place.note}</p>}
          </div>
        )}
      </div>
      <div className="commands">
        {canBrowse && (
          <>
            <span>
              <kbd>
                <ArrowUp />
              </kbd>
              <kbd>
                <ArrowDown />
              </kbd>{' '}
              Choisir
            </span>
            <span>
              <kbd>Tab</kbd> Compléter
            </span>
          </>
        )}
        <button type="submit">
          <kbd>
            <CornerDownLeft />
          </kbd>{' '}
          {completed ? 'Continuer' : 'Valider'}
        </button>
      </div>
    </form>
  )
}
