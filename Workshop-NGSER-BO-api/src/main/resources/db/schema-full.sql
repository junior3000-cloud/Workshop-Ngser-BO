-- Workshop NGSER 2026 - PostgreSQL DDL complet (copie autonome de V1__init_schema.sql)

-- 1. Users (back-office & hosts)
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(150) NOT NULL,
    password        VARCHAR(255) NOT NULL,
    firstname       VARCHAR(100) NOT NULL,
    lastname        VARCHAR(100) NOT NULL,
    role            VARCHAR(30) NOT NULL CHECK (role IN ('SUPER_ADMIN', 'ADMIN', 'HOST', 'PARTICIPANT')),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    profile_photo_url VARCHAR(500),
    created_at      TIMESTAMP NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE UNIQUE INDEX idx_users_email ON users (email);
CREATE INDEX idx_users_role ON users (role);

-- 2. Participants
CREATE TABLE participants (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    firstname           VARCHAR(100) NOT NULL,
    lastname            VARCHAR(100) NOT NULL,
    company             VARCHAR(150),
    position            VARCHAR(150),
    email               VARCHAR(150) NOT NULL,
    phone               VARCHAR(30),
    invitation_status   VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (invitation_status IN ('SENT', 'CONFIRMED', 'DECLINED', 'PENDING')),
    attendance_status   VARCHAR(20) NOT NULL DEFAULT 'ABSENT'
        CHECK (attendance_status IN ('ABSENT', 'PRESENT')),
    qr_code_signature   VARCHAR(255),
    qr_code_pdf_url     VARCHAR(500),
    confirmed_at        TIMESTAMP,
    created_at          TIMESTAMP NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE UNIQUE INDEX idx_participants_email ON participants (email);
CREATE INDEX idx_participants_qr_signature ON participants (qr_code_signature);
CREATE INDEX idx_participants_invitation_status ON participants (invitation_status);
CREATE INDEX idx_participants_attendance_status ON participants (attendance_status);

-- 3. Sessions (programme)
CREATE TABLE sessions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title                       VARCHAR(255) NOT NULL,
    description                 TEXT,
    speaker_name                VARCHAR(150),
    speaker_company_position    VARCHAR(255),
    room_name                   VARCHAR(100),
    start_time                  TIMESTAMP NOT NULL,
    end_time                    TIMESTAMP NOT NULL,
    updated_at                  TIMESTAMP NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE INDEX idx_sessions_start_time ON sessions (start_time);
CREATE INDEX idx_sessions_room_name ON sessions (room_name);

-- 4. Questionnaires
CREATE TABLE questionnaires (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           VARCHAR(255) NOT NULL,
    is_published    BOOLEAN NOT NULL DEFAULT FALSE,
    created_by      UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    created_at      TIMESTAMP NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE INDEX idx_questionnaires_published ON questionnaires (is_published);

-- 5. Questions
CREATE TABLE questions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    questionnaire_id    UUID NOT NULL REFERENCES questionnaires (id) ON DELETE CASCADE,
    label               TEXT NOT NULL,
    type                VARCHAR(30) NOT NULL
        CHECK (type IN ('SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TEXT', 'RATING')),
    options             JSONB,
    sort_order          INT NOT NULL DEFAULT 0
);

CREATE INDEX idx_questions_questionnaire_id ON questions (questionnaire_id);
CREATE INDEX idx_questions_sort_order ON questions (questionnaire_id, sort_order);

-- 6. Answers
CREATE TABLE answers (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id         UUID NOT NULL REFERENCES questions (id) ON DELETE CASCADE,
    participant_id      UUID NOT NULL REFERENCES participants (id) ON DELETE CASCADE,
    submitted_answer    TEXT,
    rating_value        INT CHECK (rating_value IS NULL OR (rating_value >= 1 AND rating_value <= 5)),
    submitted_at        TIMESTAMP NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE INDEX idx_answers_question_id ON answers (question_id);
CREATE INDEX idx_answers_participant_id ON answers (participant_id);
CREATE INDEX idx_answers_submitted_at ON answers (submitted_at);
CREATE UNIQUE INDEX idx_answers_question_participant ON answers (question_id, participant_id);

-- 7. Audit logs
CREATE TABLE audit_logs (
    id              BIGSERIAL PRIMARY KEY,
    user_id         UUID REFERENCES users (id) ON DELETE SET NULL,
    action_type     VARCHAR(100) NOT NULL,
    details         TEXT,
    ip_address      VARCHAR(45),
    timestamp       TIMESTAMP NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE INDEX idx_audit_logs_timestamp ON audit_logs (timestamp DESC);
CREATE INDEX idx_audit_logs_user_id ON audit_logs (user_id);
CREATE INDEX idx_audit_logs_action_type ON audit_logs (action_type);
