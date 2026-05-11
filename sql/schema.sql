CREATE TABLE IF NOT EXISTS task_templates (
  id                    SERIAL PRIMARY KEY,
  name                  TEXT        NOT NULL,
  section               TEXT        NOT NULL DEFAULT 'lifestyle'
                          CHECK (section IN ('diet_exercise', 'reading_studying', 'lifestyle')),
  order_index           INTEGER     NOT NULL,
  is_junk_indicator     BOOLEAN     NOT NULL DEFAULT false,
  has_screen_time_input BOOLEAN     NOT NULL DEFAULT false,
  active_from_day       INTEGER     NOT NULL DEFAULT 1,
  active_until_day      INTEGER     NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (order_index)
);

CREATE TABLE IF NOT EXISTS day_task_status (
  id                  SERIAL PRIMARY KEY,
  day_number          INTEGER      NOT NULL CHECK (day_number BETWEEN 1 AND 100),
  task_template_id    INTEGER      NOT NULL REFERENCES task_templates(id) ON DELETE CASCADE,
  status              TEXT         NOT NULL DEFAULT 'not_complete'
                        CHECK (status IN ('completed', 'not_complete', 'partial_completed')),
  description         TEXT         NULL,
  duration_minutes    INTEGER      NULL
                        CHECK (duration_minutes IN (15,30,45,60,90,120,150,180,240)),
  screen_time_hours   NUMERIC(4,2) NULL,
  updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (day_number, task_template_id)
);

CREATE INDEX IF NOT EXISTS idx_dts_day  ON day_task_status(day_number);
CREATE INDEX IF NOT EXISTS idx_dts_tmpl ON day_task_status(task_template_id);
