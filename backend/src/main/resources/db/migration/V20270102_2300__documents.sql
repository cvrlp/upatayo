create schema if not exists documents;

create table documents.document (
    id           uuid primary key     default uuidv7(),
    type         text        not null check (type in ('PHOTO', 'PDF')),
    owner_type   text check (owner_type in ('LANDLORD', 'HOME')),
    owner_id     uuid,
    added_at     timestamptz not null default now(),
    delete_after timestamptz,
    check ((owner_type is null) = (owner_id is null)),
    check (owner_id is not null or delete_after is not null)
);

create index document_owner_idx on documents.document (owner_id, id);

create index document_delete_after_idx on documents.document (delete_after) where delete_after is not null;
