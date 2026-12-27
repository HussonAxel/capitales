import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react'
import { useAppHotkeys, useFormatForAria, useHotkey } from '@tanstack/react-hotkeys'
import { Check, CornerDownLeft, Eye, Flame, Keyboard, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { sounds } from '../game/sounds'
import type { Place } from '../data/places'
import { indexAnswers, matchText, normalize, search } from '../game/answers'
import type { Game, Settings } from '../game/quiz'
import { useLanguage } from '../language'
import { useAlignment } from './useAlignment'
import { DecryptedText, MaskedMatch } from './DecryptedText'
import { HotkeyKeycaps } from './Keycap'
import { useLiquidScroll } from './useLiquidScroll'

interface Props {
  place: Place
  deck: string[]
  alternative?: string
  settings: Settings
  inputRef: RefObject<HTMLInputElement | null>
  phase: Game['phase']
  wrongAttempt: number
  streak: number
  dialogOpen: boolean
  canGoPrev: boolean
  canGoNext: boolean
  submit: (answer: string) => void
  resetError: () => void
  onNavigateQuestion: (direction: 1 | -1) => void
  onOpenShortcuts: () => void
  pulseHotkey: (id: string) => void
  isHotkeyPressed: (id: string) => boolean
}

export function AnswerField({
  place,
  deck,
  alternative,
  settings,
  phase,
  wrongAttempt,
  streak,
  dialogOpen,
  canGoPrev,
  canGoNext,
  inputRef,
  submit,
  resetError,
  onNavigateQuestion,
  onOpenShortcuts,
  pulseHotkey,
  isHotkeyPressed,
}: Props) {
  const { t, directory } = useLanguage()
  const { level, target, region } = settings
  const completed = phase !== 'typing'
  const easy = level === 'easy'
  const masked = level === 'hard'
  const reducedMotion = !!useReducedMotion()
  const hotkeys = useAppHotkeys()
  const formatForAria = useFormatForAria()

  // Les brouillons restent en mémoire uniquement pendant la série.
  const drafts = useMemo(() => new Map<string, string>(), [deck, level])
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState<number | null>(null)
  const [fadeTop, setFadeTop] = useState(false)
  const [fadeBottom, setFadeBottom] = useState(false)

  // États pour les animations d'écriture et le curseur fluide.
  const [focused, setFocused] = useState(false)
  const [caretIndex, setCaretIndex] = useState(0)
  const [caretWidth, setCaretWidth] = useState(0)
  const [hasSelection, setHasSelection] = useState(false)
  const [isComposing, setIsComposing] = useState(false)
  const [isOverflowing, setIsOverflowing] = useState(false)
  const [typingActive, setTypingActive] = useState(false)
  const [underlinePulse, setUnderlinePulse] = useState(0)
  const [settledLength, setSettledLength] = useState(0)
  const [waveEpoch, setWaveEpoch] = useState(0)
  const [evaporated, setEvaporated] = useState<{ id: number; text: string } | null>(null)
  const [liquidStretch, setLiquidStretch] = useState(false)
  const [finePointer, setFinePointer] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(pointer: fine)').matches : true,
  )

  const list = useRef<HTMLDivElement>(null)
  const board = useRef<HTMLDivElement>(null)
  const ruler = useRef<HTMLSpanElement>(null)
  const prevCount = useRef<number>(0)
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const evaporateTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const stretchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const index = useMemo(
    () => indexAnswers(directory.inRegion(region), target),
    [directory, region, target],
  )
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
  const canBrowse = easy && count > 0
  // « UK » doit valider le Royaume-Uni même si la liste ne propose que l’Ukraine.
  const alias = easy ? index.aliases.get(normalize(query)) : undefined
  const activeIndex = cursor ?? (alias ? matches.findIndex((item) => item.id === alias) : 0)
  const current = matches[activeIndex]
  const completion = current ?? matches[0]
  const canComplete = Boolean(canBrowse && query && completion && query !== matchText(completion))
  const hasRows = !completed && (easy || (masked && !!normalize(query)))
  const beamHeight = Math.min(header + base * 0.34 + count * line + 8, height)
  const liquidScroll = useLiquidScroll(list, reducedMotion, hasRows)

  const countDirection = count > prevCount.current ? -1 : 1
  useEffect(() => {
    prevCount.current = count
  }, [count])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const media = window.matchMedia('(pointer: fine)')
    const sync = () => setFinePointer(media.matches)
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    return () => {
      if (settleTimer.current) clearTimeout(settleTimer.current)
      if (typingTimer.current) clearTimeout(typingTimer.current)
      if (evaporateTimer.current) clearTimeout(evaporateTimer.current)
      if (stretchTimer.current) clearTimeout(stretchTimer.current)
    }
  }, [])

  useLayoutEffect(() => {
    if (completed) drafts.delete(place.id)
    const nextQuery = drafts.get(place.id) ?? ''
    setQuery(nextQuery)
    setSettledLength(nextQuery.length)
    setCaretIndex(nextQuery.length)
    setEvaporated(null)
    setCursor(null)
    resetError()
  }, [place, drafts, completed, resetError])

  useLayoutEffect(() => {
    if (!wrongAttempt) return
    inputRef.current?.select()
    setHasSelection(true)
    if (reducedMotion) return
    const shake = board.current?.animate(
      { transform: [0, -7, 6, -4, 3, 0].map((x) => `translateX(${x}px)`) },
      { duration: 310, easing: 'ease-out' },
    )
    return () => shake?.cancel()
  }, [wrongAttempt, inputRef, reducedMotion])

  const syncCaret = useCallback(() => {
    const el = inputRef.current
    if (!el) return
    const start = el.selectionStart ?? el.value.length
    const end = el.selectionEnd ?? start
    setCaretIndex(end)
    setHasSelection(start !== end)
    setIsOverflowing(el.scrollWidth > el.clientWidth + 2 || el.scrollLeft > 0)
  }, [inputRef])

  useLayoutEffect(() => {
    if (ruler.current) {
      setCaretWidth(ruler.current.getBoundingClientRect().width)
    }
    const el = inputRef.current
    if (el) {
      setIsOverflowing(el.scrollWidth > el.clientWidth + 2 || el.scrollLeft > 0)
    }
  }, [query, caretIndex, inputSize, gap, offset, band, inputRef])

  const scrolled = useCallback(() => {
    const box = list.current
    setFadeTop(!!box && box.scrollTop > 2)
    setFadeBottom(!!box && box.scrollTop + box.clientHeight < box.scrollHeight - 2)
  }, [])

  useLayoutEffect(() => {
    if (!list.current) return
    const resize = new ResizeObserver(scrolled)
    resize.observe(list.current)
    liquidScroll.snap(0)
    scrolled()
    return () => resize.disconnect()
  }, [query, count, line, hasRows, place, liquidScroll, scrolled])

  const pokeTyping = useCallback(() => {
    if (reducedMotion) return
    setTypingActive(true)
    setUnderlinePulse((n) => n + 1)
    if (typingTimer.current) clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(() => setTypingActive(false), 430)
  }, [reducedMotion])

  const edit = useCallback(
    (value: string, options?: { cascade?: boolean; evaporate?: boolean }) => {
      const previous = query
      setCursor(null)
      drafts.set(place.id, value)
      setQuery(value)
      resetError()

      if (settleTimer.current) clearTimeout(settleTimer.current)

      if (!reducedMotion) {
        if (options?.evaporate && previous.trim()) {
          setEvaporated({ id: Date.now(), text: previous })
          if (evaporateTimer.current) clearTimeout(evaporateTimer.current)
          evaporateTimer.current = setTimeout(() => setEvaporated(null), 220)
        }

        if (value.length > previous.length && value.startsWith(previous)) {
          const added = value.length - previous.length
          setSettledLength(previous.length)
          setWaveEpoch((n) => n + 1)
          const staggerMs = options?.cascade ? Math.min(added, 12) * 18 : Math.min(added, 4) * 14
          settleTimer.current = setTimeout(() => setSettledLength(value.length), 185 + staggerMs)
        } else {
          setSettledLength(value.length)
        }
        pokeTyping()
      } else {
        setSettledLength(value.length)
      }

      const el = inputRef.current
      const nextCaret =
        options?.cascade || options?.evaporate ? value.length : (el?.selectionEnd ?? value.length)
      setCaretIndex(Math.min(nextCaret, value.length))
      setHasSelection(false)
    },
    [drafts, inputRef, place.id, pokeTyping, query, reducedMotion, resetError],
  )

  const go = useCallback(
    (delta: number) => {
      if (!canBrowse) return
      const nextIndex =
        activeIndex < 0 ? (delta > 0 ? 0 : count - 1) : (activeIndex + delta + count) % count
      setCursor(nextIndex)
      sounds.select(delta)

      if (!reducedMotion) {
        setLiquidStretch(true)
        if (stretchTimer.current) clearTimeout(stretchTimer.current)
        stretchTimer.current = setTimeout(() => setLiquidStretch(false), 120)
      }

      const row = list.current?.querySelector<HTMLElement>(`#choice-${nextIndex}`) ?? undefined
      liquidScroll.scrollRowIntoView(row, line)
    },
    [activeIndex, canBrowse, count, line, liquidScroll, reducedMotion],
  )

  const completeSuggestion = useCallback(() => {
    if (!canComplete || !completion) return
    edit(matchText(completion), { cascade: true })
    sounds.select()
  }, [canComplete, completion, edit])

  const clearInput = useCallback(() => {
    if (completed || !query) return
    edit('', { evaporate: true })
  }, [completed, edit, query])

  const confirm = useCallback(
    (answer?: string) => {
      const value = answer ?? (canBrowse && current ? matchText(current) : query)
      if (!completed && !normalize(value)) {
        inputRef.current?.focus()
        return
      }
      submit(value)
      inputRef.current?.focus({ preventScroll: true })
    },
    [canBrowse, completed, current, inputRef, query, submit],
  )

  useHotkey(
    hotkeys['answer.prev'],
    (event) => {
      if (event.isComposing) return
      pulseHotkey('answer.prev')
      go(-1)
    },
    { target: inputRef, enabled: !dialogOpen && canBrowse },
  )

  useHotkey(
    hotkeys['answer.next'],
    (event) => {
      if (event.isComposing) return
      pulseHotkey('answer.next')
      go(1)
    },
    { target: inputRef, enabled: !dialogOpen && canBrowse },
  )

  useHotkey(
    hotkeys['answer.complete'],
    (event) => {
      if (event.isComposing) return
      pulseHotkey('answer.complete')
      completeSuggestion()
    },
    { target: inputRef, enabled: !dialogOpen && canComplete },
  )

  useHotkey(
    hotkeys['answer.clear'],
    (event) => {
      if (event.isComposing) return
      pulseHotkey('answer.clear')
      clearInput()
    },
    { target: inputRef, enabled: !dialogOpen && !completed && Boolean(query) },
  )

  useHotkey(
    hotkeys['answer.submit'],
    (event) => {
      if (event.isComposing) return
      pulseHotkey('answer.submit')
      confirm()
    },
    { target: inputRef, enabled: !dialogOpen },
  )

  const useKineticMirror =
    !reducedMotion &&
    !completed &&
    !isComposing &&
    !hasSelection &&
    !isOverflowing &&
    query.length > 0 &&
    settledLength < query.length

  const showLiquidCaret =
    !reducedMotion &&
    finePointer &&
    focused &&
    !completed &&
    !hasSelection &&
    !isComposing &&
    !isOverflowing

  const showAnimatedPlaceholder = !reducedMotion && !completed
  const caretLeft = offset + gap + caretWidth
  const caretHeight = Math.max(20, Math.round(inputSize * 1.06))
  const choicesFadeClass =
    fadeTop && fadeBottom ? 'fade-both' : fadeBottom ? 'fade-bottom' : fadeTop ? 'fade-top' : ''

  const inputClasses = [
    completed && masked ? 'decoding' : band ? 'highlighted' : '',
    useKineticMirror ? 'mirrored' : '',
    showLiquidCaret ? 'custom-caret' : '',
    showAnimatedPlaceholder ? 'has-animated-placeholder' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <form
      className={`answers ${level === 'expert' ? 'solo' : ''}`}
      onSubmit={(event) => {
        event.preventDefault()
        pulseHotkey('answer.submit')
        confirm()
      }}
    >
      <div
        className="lookup"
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
        <motion.div
          className="beam"
          initial={false}
          animate={{
            x: offset,
            width: band,
            height: beamHeight,
          }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 520, damping: 36, mass: 0.65 }
          }
        />
        <div
          className={`entry ${compact ? 'compact' : ''} ${focused && !completed ? 'focused' : ''}`}
          style={{ height: header }}
        >
          <input
            ref={inputRef}
            value={text}
            placeholder={t.answer.placeholder}
            aria-label={target === 'country' ? t.countryToFind : t.capitalToFind}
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
            className={inputClasses}
            style={{ paddingLeft: gap, fontSize: inputSize }}
            onFocus={() => {
              setFocused(true)
              syncCaret()
            }}
            onBlur={() => setFocused(false)}
            onSelect={syncCaret}
            onClick={syncCaret}
            onKeyUp={syncCaret}
            onCompositionStart={() => setIsComposing(true)}
            onCompositionEnd={(e) => {
              setIsComposing(false)
              edit(e.currentTarget.value)
            }}
            onChange={(e) => edit(e.target.value)}
            onKeyDown={(event) => {
              if (event.repeat && event.key === 'Enter') {
                event.preventDefault()
              }
            }}
          />

          {/* Règle invisible calée au pixel près pour positionner le curseur fluide */}
          <span
            ref={ruler}
            className="caret-ruler"
            aria-hidden="true"
            style={{ fontSize: inputSize }}
          >
            {query.slice(0, caretIndex)}
          </span>

          {/* Placeholder fluide qui glisse et s'estompe à la première lettre */}
          {showAnimatedPlaceholder && (
            <AnimatePresence initial={false}>
              {!query && (
                <motion.span
                  key="placeholder"
                  className="animated-placeholder"
                  aria-hidden="true"
                  style={{ left: offset + gap, fontSize: inputSize }}
                  initial={{ opacity: 0, x: -6, filter: 'blur(3px)' }}
                  animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, x: 10, filter: 'blur(3px)' }}
                  transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  {t.answer.placeholder}
                </motion.span>
              )}
            </AnimatePresence>
          )}

          {/* Effet d'évaporation quand on efface le champ avec Échap */}
          {!reducedMotion && (
            <AnimatePresence>
              {evaporated && !query && !completed && (
                <motion.span
                  key={evaporated.id}
                  className="evaporated-text"
                  aria-hidden="true"
                  style={{ left: offset + gap, fontSize: inputSize }}
                  initial={{ opacity: 0.72, y: 0, filter: 'blur(0px)' }}
                  animate={{ opacity: 0, y: -9, filter: 'blur(4px)' }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.19, ease: [0.22, 1, 0.36, 1] }}
                >
                  {evaporated.text}
                </motion.span>
              )}
            </AnimatePresence>
          )}

          {/* Miroir cinétique pour les nouvelles lettres tapées ou complétées par Tab */}
          {useKineticMirror && (
            <span
              className={`input-mirror ${band ? 'highlighted' : ''}`}
              aria-hidden="true"
              style={{
                left: offset,
                paddingLeft: gap,
                fontSize: inputSize,
              }}
            >
              <span>{query.slice(0, settledLength)}</span>
              {Array.from(query.slice(settledLength), (char, idx) => (
                <motion.span
                  key={`${waveEpoch}-${settledLength + idx}`}
                  className="typed-char"
                  initial={{ opacity: 0, y: 5, scale: 0.84, filter: 'blur(3px)' }}
                  animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                  transition={{
                    type: 'spring',
                    stiffness: 650,
                    damping: 27,
                    mass: 0.48,
                    delay: idx * 0.016,
                  }}
                >
                  {char === ' ' ? '\u00A0' : char}
                </motion.span>
              ))}
            </span>
          )}

          {/* Curseur fluide à ressort (façon Monkeytype), coloré selon la bande blanche */}
          {showLiquidCaret && (
            <motion.span
              className={`liquid-caret ${band ? 'on-beam' : ''} ${typingActive ? 'typing' : ''}`}
              aria-hidden="true"
              initial={false}
              animate={{
                x: caretLeft,
                height: caretHeight,
                scaleY: typingActive ? 1.04 : 1,
              }}
              transition={{ type: 'spring', stiffness: 740, damping: 38, mass: 0.42 }}
            />
          )}

          {/* Onde lumineuse subtile le long du soulignement à chaque frappe */}
          {!reducedMotion && !completed && underlinePulse > 0 && (
            <span
              key={`ripple-${underlinePulse}`}
              className="entry-ripple"
              aria-hidden="true"
              style={{ '--caret-x': `${caretLeft}px` } as CSSProperties}
            />
          )}

          {completed && masked && <DecryptedText key={text} text={text} fontSize={inputSize} />}
          {wrongAttempt ? (
            <span key={wrongAttempt} className="answer-meta incorrect" aria-hidden="true">
              <X size={18} /> {t.answer.attempt(wrongAttempt)} <span>· {t.answer.retry}</span>
            </span>
          ) : hasRows ? (
            <span className="answer-meta" aria-live="polite">
              <span className="meta-count">
                {reducedMotion ? (
                  count
                ) : (
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={count}
                      className="meta-digit"
                      initial={{ opacity: 0, y: countDirection * 8, filter: 'blur(2px)' }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      exit={{ opacity: 0, y: -countDirection * 8, filter: 'blur(2px)' }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {count}
                    </motion.span>
                  </AnimatePresence>
                )}
              </span>{' '}
              {t.answer.count(target, count)}
            </span>
          ) : null}
          <button
            type="submit"
            className="submit-icon"
            aria-label={completed ? t.answer.continue : t.answer.submitLabel}
          >
            <CornerDownLeft size={23} />
          </button>
        </div>

        {masked && !normalize(query) && !completed && (
          <p className="masked-help">{t.answer.maskedHelp}</p>
        )}
        {hasRows && (
          <div
            className={`choices ${choicesFadeClass}`}
            ref={list}
            id="answers"
            role={easy ? 'listbox' : 'list'}
            aria-label={easy ? t.answer.suggestions : t.answer.maskedMatches}
            onScroll={scrolled}
          >
            {canBrowse && activeIndex >= 0 && (
              <motion.div
                className="choice-indicator"
                aria-hidden="true"
                initial={false}
                animate={{
                  y: activeIndex * line,
                  height: line,
                  scaleY: liquidStretch && !reducedMotion ? 1.07 : 1,
                }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 520, damping: 34, mass: 0.62 }
                }
              >
                <CornerDownLeft className="active-icon" size={23} />
              </motion.div>
            )}
            {matches.map((item, i) => {
              const { before, hit, after } = item
              const active = easy && i === activeIndex
              const near = easy && activeIndex >= 0 && Math.abs(i - activeIndex) === 1
              const size = sizes[i]
              return (
                <motion.div
                  key={item.id}
                  id={`choice-${i}`}
                  role={easy ? 'option' : 'listitem'}
                  aria-selected={easy ? active : undefined}
                  aria-label={
                    easy ? matchText(item) : t.answer.maskedMatch(before.length, hit, after.length)
                  }
                  className={`choice ${active ? 'active' : near ? 'near' : ''}`}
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
                </motion.div>
              )
            })}
            {!count && <p className="empty">{t.answer.noSuggestion}</p>}
          </div>
        )}
        {completed && (
          <div className="feedback">
            <div>
              {phase === 'correct' ? (
                <>
                  <Check className="success-check" /> {t.answer.correct}
                  {streak > 1 && (
                    <span className="streak">
                      <Flame size={18} />
                      {t.answer.streak(streak)}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <Eye /> {t.answerRevealed}
                </>
              )}
            </div>
            {place.note && <p>{place.note}</p>}
          </div>
        )}
      </div>
      <div className="commands" aria-label={t.answer.activeShortcuts}>
        {canBrowse && (
          <>
            <span
              className={`command-item ${
                isHotkeyPressed('answer.prev') || isHotkeyPressed('answer.next') ? 'lit' : ''
              }`}
            >
              <HotkeyKeycaps
                binding={hotkeys['answer.prev'].hotkey}
                pressed={isHotkeyPressed('answer.prev')}
              />
              <HotkeyKeycaps
                binding={hotkeys['answer.next'].hotkey}
                pressed={isHotkeyPressed('answer.next')}
              />
              <span>{t.answer.choose}</span>
            </span>
            {hotkeys['answer.complete'].hotkey && (
              <button
                type="button"
                className={`command-item ${isHotkeyPressed('answer.complete') ? 'lit' : ''}`}
                disabled={!canComplete}
                aria-keyshortcuts={formatForAria(hotkeys['answer.complete'].hotkey)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  pulseHotkey('answer.complete')
                  completeSuggestion()
                }}
              >
                <HotkeyKeycaps
                  binding={hotkeys['answer.complete'].hotkey}
                  pressed={isHotkeyPressed('answer.complete')}
                />
                <span>{t.answer.complete}</span>
              </button>
            )}
          </>
        )}
        <button
          type="submit"
          className={`command-item ${isHotkeyPressed('answer.submit') ? 'lit' : ''}`}
          aria-keyshortcuts={formatForAria(hotkeys['answer.submit'].hotkey)}
        >
          <HotkeyKeycaps
            binding={hotkeys['answer.submit'].hotkey}
            pressed={isHotkeyPressed('answer.submit')}
          />
          <span>{completed ? t.answer.continue : t.answer.submit}</span>
        </button>
        {!completed && (hotkeys['question.prev'].hotkey || hotkeys['question.next'].hotkey) && (
          <>
            {hotkeys['question.prev'].hotkey && (
              <button
                type="button"
                className={`command-item ${isHotkeyPressed('question.prev') ? 'lit' : ''}`}
                disabled={!canGoPrev}
                aria-keyshortcuts={formatForAria(hotkeys['question.prev'].hotkey)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  pulseHotkey('question.prev')
                  onNavigateQuestion(-1)
                }}
              >
                <HotkeyKeycaps
                  binding={hotkeys['question.prev'].hotkey}
                  pressed={isHotkeyPressed('question.prev')}
                />
                <span>{t.question.back}</span>
              </button>
            )}
            {hotkeys['question.next'].hotkey && (
              <button
                type="button"
                className={`command-item ${isHotkeyPressed('question.next') ? 'lit' : ''}`}
                disabled={!canGoNext}
                aria-keyshortcuts={formatForAria(hotkeys['question.next'].hotkey)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  pulseHotkey('question.next')
                  onNavigateQuestion(1)
                }}
              >
                <HotkeyKeycaps
                  binding={hotkeys['question.next'].hotkey}
                  pressed={isHotkeyPressed('question.next')}
                />
                <span>{t.question.skip}</span>
              </button>
            )}
          </>
        )}
        <button
          type="button"
          className={`command-item command-shortcuts ${
            isHotkeyPressed('shortcuts.open') ? 'lit' : ''
          }`}
          aria-keyshortcuts={formatForAria(hotkeys['shortcuts.open'].hotkey)}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            pulseHotkey('shortcuts.open')
            onOpenShortcuts()
          }}
        >
          {hotkeys['shortcuts.open'].hotkey ? (
            <HotkeyKeycaps
              binding={hotkeys['shortcuts.open'].hotkey}
              pressed={isHotkeyPressed('shortcuts.open')}
            />
          ) : (
            <Keyboard size={15} aria-hidden="true" />
          )}
          <span>{t.answer.shortcuts}</span>
        </button>
      </div>
    </form>
  )
}
