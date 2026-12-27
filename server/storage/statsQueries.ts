export const insertEvent = `
  INSERT INTO user_answer_events (
    user_id, place_id, target, level, attempts, revealed, first_try, local_date, created_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`

export const upsertPlace = `
  INSERT INTO user_place_stats (
    user_id, place_id, target, total_seen, first_try_count, mistake_count,
    reveal_count, wrong_attempts, consecutive_clean, last_missed_at, last_seen_at
  ) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT (user_id, place_id, target) DO UPDATE SET
    total_seen = total_seen + 1,
    first_try_count = first_try_count + excluded.first_try_count,
    mistake_count = mistake_count + excluded.mistake_count,
    reveal_count = reveal_count + excluded.reveal_count,
    wrong_attempts = wrong_attempts + excluded.wrong_attempts,
    consecutive_clean = CASE
      WHEN excluded.first_try_count = 1 THEN consecutive_clean + 1
      ELSE 0
    END,
    last_missed_at = CASE
      WHEN excluded.mistake_count = 1 THEN excluded.last_missed_at
      ELSE last_missed_at
    END,
    last_seen_at = excluded.last_seen_at
`

export const activeDates =
  'SELECT DISTINCT local_date FROM user_answer_events WHERE user_id = ? ORDER BY local_date ASC'

export const dailyActivity = `
  SELECT
    local_date,
    COUNT(*) AS total,
    SUM(first_try) AS first_try,
    SUM(CASE WHEN first_try = 0 THEN 1 ELSE 0 END) AS mistakes,
    SUM(revealed) AS revealed
  FROM user_answer_events
  WHERE user_id = ?
  GROUP BY local_date
  ORDER BY local_date ASC
`

export const mistakes = `
  SELECT
    place_id, target, total_seen, first_try_count, mistake_count,
    reveal_count, wrong_attempts, consecutive_clean, last_missed_at, last_seen_at
  FROM user_place_stats
  WHERE user_id = ? AND mistake_count > 0
`

export const byTarget = `
  SELECT
    target,
    COUNT(*) AS total,
    SUM(first_try) AS first_try,
    SUM(CASE WHEN first_try = 0 THEN 1 ELSE 0 END) AS mistakes
  FROM user_answer_events
  WHERE user_id = ?
  GROUP BY target
`

export const events = `
  SELECT place_id, target, level, attempts, revealed, first_try, local_date, created_at
  FROM user_answer_events
  WHERE user_id = ?
  ORDER BY created_at ASC
`

export const deleteEvents = 'DELETE FROM user_answer_events WHERE user_id = ?'

export const deletePlaces = 'DELETE FROM user_place_stats WHERE user_id = ?'
