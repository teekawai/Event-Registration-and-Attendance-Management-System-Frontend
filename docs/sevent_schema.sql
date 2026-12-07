-- SEvent – Event Registration & Attendance Management System
-- PostgreSQL schema (bản thiết kế, 03/12/2026; đã bỏ CM-03, CM-04, AD-03, OR-09, OR-12, ST-06, PA-09;
-- 05/12/2026: bỏ 16 cột không chức năng nào dùng;
-- 05/12/2026 (2): 1 Organiser nhiều sự kiện, bỏ sessions.code, thêm users.phone + users.organization). Thực tế sẽ sinh bằng EF Core migration;
-- file này để xem, review và thử nhanh trên Postgres/Neon.

CREATE TABLE users (
    id              int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email           varchar(255) NOT NULL UNIQUE,
    password_hash   varchar(255) NOT NULL,
    full_name       varchar(100) NOT NULL,         -- Organiser: người đại diện đơn vị
    phone           varchar(20),                   -- SĐT liên hệ
    organization    varchar(200),                  -- Organiser: CLB/công ty; Speaker: nơi công tác
    role            varchar(20)  NOT NULL
        CHECK (role IN ('Admin','Organiser','Staff','Speaker','Participant')),
    created_at      timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX ix_users_role ON users (role);

CREATE TABLE categories (
    id              int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name            varchar(100) NOT NULL,
    description     varchar(500),
    is_deleted      boolean      NOT NULL DEFAULT false,
    created_at      timestamptz  NOT NULL DEFAULT now(),
    updated_at      timestamptz  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX ux_categories_name ON categories (name) WHERE is_deleted = false;

CREATE TABLE venues (
    id              int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name            varchar(150) NOT NULL,
    address         varchar(300) NOT NULL,
    capacity        int          NOT NULL CHECK (capacity > 0),
    is_deleted      boolean      NOT NULL DEFAULT false,
    created_at      timestamptz  NOT NULL DEFAULT now(),
    updated_at      timestamptz  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX ux_venues_name ON venues (name) WHERE is_deleted = false;

CREATE TABLE events (
    id                      int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name                    varchar(200) NOT NULL,
    description             text,
    category_id             int          NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    organiser_id            int          NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    start_at                timestamptz  NOT NULL,
    end_at                  timestamptz  NOT NULL,
    registration_deadline   timestamptz  NOT NULL,
    min_attendance_rate     smallint     NOT NULL DEFAULT 80
        CHECK (min_attendance_rate BETWEEN 0 AND 100),
    status                  varchar(30)  NOT NULL DEFAULT 'Draft'
        CHECK (status IN ('Draft','Published','RegistrationClosed','Completed','Cancelled')),
    created_at              timestamptz  NOT NULL DEFAULT now(),
    updated_at              timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT ck_events_dates    CHECK (end_at > start_at),
    CONSTRAINT ck_events_deadline CHECK (registration_deadline <= start_at)
);
CREATE INDEX ix_events_status_start ON events (status, start_at);
CREATE INDEX ix_events_category ON events (category_id);
CREATE INDEX ix_events_organiser ON events (organiser_id);

CREATE TABLE event_status_history (
    id              int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id        int          NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    from_status     varchar(30),                       -- NULL = lúc tạo sự kiện
    to_status       varchar(30)  NOT NULL,
    changed_by_id   int          NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    changed_at      timestamptz  NOT NULL DEFAULT now(),
    note            varchar(500)
);
CREATE INDEX ix_event_status_history_event ON event_status_history (event_id, changed_at);

CREATE TABLE sessions (
    id              int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id        int          NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    title           varchar(200) NOT NULL,
    venue_id        int          NOT NULL REFERENCES venues(id) ON DELETE RESTRICT,
    start_at        timestamptz  NOT NULL,
    end_at          timestamptz  NOT NULL,
    capacity        int          NOT NULL CHECK (capacity > 0),
    created_at      timestamptz  NOT NULL DEFAULT now(),
    updated_at      timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT ck_sessions_time CHECK (end_at > start_at)
);
CREATE INDEX ix_sessions_event_start ON sessions (event_id, start_at);
CREATE INDEX ix_sessions_venue_start ON sessions (venue_id, start_at);

CREATE TABLE event_staff (
    event_id        int          NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    user_id         int          NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    PRIMARY KEY (event_id, user_id)
);
CREATE INDEX ix_event_staff_user ON event_staff (user_id);

CREATE TABLE session_speakers (
    session_id      int          NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    user_id         int          NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    PRIMARY KEY (session_id, user_id)
);
CREATE INDEX ix_session_speakers_user ON session_speakers (user_id);

CREATE TABLE registrations (
    id                  int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code                varchar(10)  NOT NULL UNIQUE,
    session_id          int          NOT NULL REFERENCES sessions(id) ON DELETE RESTRICT,
    participant_id      int          NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status              varchar(20)  NOT NULL
        CHECK (status IN ('Confirmed','Waitlisted','Cancelled','Attended','Absent')),
    source              varchar(10)  NOT NULL DEFAULT 'Web' CHECK (source IN ('Web','XmlImport')),
    registered_at       timestamptz  NOT NULL DEFAULT now(),   -- thứ tự danh sách chờ
    check_in_at         timestamptz,
    updated_at          timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT ck_registrations_attended CHECK (status <> 'Attended' OR check_in_at IS NOT NULL)
);
-- mỗi người chỉ 1 lượt còn hiệu lực trên 1 phiên; hủy rồi đăng ký lại được
CREATE UNIQUE INDEX ux_registrations_active ON registrations (session_id, participant_id)
    WHERE status <> 'Cancelled';
CREATE INDEX ix_registrations_session_status ON registrations (session_id, status, registered_at);
CREATE INDEX ix_registrations_participant ON registrations (participant_id);

CREATE TABLE registration_status_history (
    id                  int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    registration_id     int          NOT NULL REFERENCES registrations(id) ON DELETE CASCADE,
    from_status         varchar(20),                   -- NULL = lúc tạo
    to_status           varchar(20)  NOT NULL,
    changed_by_id       int          REFERENCES users(id) ON DELETE RESTRICT,  -- NULL = hệ thống
    changed_at          timestamptz  NOT NULL DEFAULT now(),
    note                varchar(500)
);
CREATE INDEX ix_registration_status_history_reg ON registration_status_history (registration_id, changed_at);

CREATE TABLE feedbacks (
    id                  int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    registration_id     int          NOT NULL UNIQUE REFERENCES registrations(id) ON DELETE RESTRICT,
    rating              smallint     NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment             varchar(1000),
    created_at          timestamptz  NOT NULL DEFAULT now()
);

CREATE TABLE certificates (
    id                  int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id            int          NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
    participant_id      int          NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    issued_at           timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT uq_certificates_event_participant UNIQUE (event_id, participant_id)
);
CREATE INDEX ix_certificates_participant ON certificates (participant_id);
