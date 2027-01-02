create schema if not exists audit;

create table audit.entry (
    id           uuid primary key     default uuidv7(),
    staff_id     uuid        not null,
    action       text        not null check (action ~ '^[A-Z][A-Z_]{1,63}$'),
    subject_type text        not null check (subject_type ~ '^[A-Z][A-Z_]{1,63}$'),
    subject_id   uuid        not null,
    details      jsonb       not null
        check (jsonb_typeof(details) = 'object' and octet_length(details::text) <= 10000),
    created_at   timestamptz not null default now()
);

create function audit.refuse_change() returns trigger
    language plpgsql as
$$
begin
    raise exception 'An audit entry is permanent.' using errcode = 'restrict_violation';
end;
$$;

create trigger entry_is_permanent
    before update or delete or truncate
    on audit.entry
    for each statement
execute function audit.refuse_change();

alter table audit.entry enable always trigger entry_is_permanent;
