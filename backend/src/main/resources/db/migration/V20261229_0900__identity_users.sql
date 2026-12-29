create schema if not exists identity;

create table identity.user_account (
    id         uuid primary key     default uuidv7(),
    issuer     text        not null,
    subject    text        not null,
    email      text        not null,
    created_at timestamptz not null default now(),
    unique (issuer, subject)
);
