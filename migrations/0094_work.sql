-- The shop's own stages, one job per line that needs work, and the parts a job waits for.

CREATE TABLE work_stage (
    id text CONSTRAINT work_stage_pkey PRIMARY KEY DEFAULT new_id('stg_'),
    store_id text NOT NULL CONSTRAINT work_stage_store_fkey REFERENCES store (id),
    code text NOT NULL,
    name text NOT NULL,
    position int NOT NULL,
    -- What the shopper reads; null: the stage is for staff only.
    words text,
    ready boolean NOT NULL DEFAULT false,
    archived boolean NOT NULL DEFAULT false,
    CONSTRAINT work_stage_code_key UNIQUE (store_id, code),
    CONSTRAINT work_stage_store_id_key UNIQUE (store_id, id)
);

CREATE TABLE work_job (
    id text CONSTRAINT work_job_pkey PRIMARY KEY DEFAULT new_id('job_'),
    store_id text NOT NULL CONSTRAINT work_job_store_fkey REFERENCES store (id),
    order_id text NOT NULL,
    line_id text NOT NULL,
    stage_id text NOT NULL,
    person text,
    due_on date,
    shopper_on date,
    place text,
    measurements jsonb CONSTRAINT work_job_measurements_check CHECK (jsonb_typeof(measurements) = 'object'),
    note text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT work_job_line_key UNIQUE (store_id, line_id),
    CONSTRAINT work_job_store_id_key UNIQUE (store_id, id),
    CONSTRAINT work_job_line_fkey FOREIGN KEY (store_id, line_id, order_id) REFERENCES order_line (store_id, id, order_id),
    CONSTRAINT work_job_stage_fkey FOREIGN KEY (store_id, stage_id) REFERENCES work_stage (store_id, id)
);
-- Query: the board, newest first, by stage and by due day; an order's jobs.
CREATE INDEX work_job_new_idx ON work_job (store_id, created_at DESC, id);
CREATE INDEX work_job_stage_idx ON work_job (store_id, stage_id, created_at DESC, id);
CREATE INDEX work_job_due_idx ON work_job (store_id, due_on, id);
CREATE INDEX work_job_order_idx ON work_job (store_id, order_id);

CREATE TABLE work_history (
    id bigint GENERATED ALWAYS AS IDENTITY CONSTRAINT work_history_pkey PRIMARY KEY,
    store_id text NOT NULL CONSTRAINT work_history_store_fkey REFERENCES store (id),
    job_id text NOT NULL,
    stage_id text NOT NULL,
    actor text NOT NULL DEFAULT '',
    note text,
    at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT work_history_job_fkey FOREIGN KEY (store_id, job_id) REFERENCES work_job (store_id, id) ON DELETE CASCADE,
    CONSTRAINT work_history_stage_fkey FOREIGN KEY (store_id, stage_id) REFERENCES work_stage (store_id, id)
);
-- Query: a job's history.
CREATE INDEX work_history_job_idx ON work_history (store_id, job_id, id);

CREATE TABLE work_part (
    id text CONSTRAINT work_part_pkey PRIMARY KEY DEFAULT new_id('part_'),
    store_id text NOT NULL CONSTRAINT work_part_store_fkey REFERENCES store (id),
    job_id text NOT NULL,
    what text NOT NULL,
    supplier text,
    expected_on date,
    arrived_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT work_part_job_fkey FOREIGN KEY (store_id, job_id) REFERENCES work_job (store_id, id) ON DELETE CASCADE
);
-- Query: a job's parts, and jobs still waiting.
CREATE INDEX work_part_job_idx ON work_part (store_id, job_id, id);
