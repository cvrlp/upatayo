alter table listings.listing
    add column submitted_at timestamptz;

update listings.listing
set submitted_at = created_at
where status = 'IN_REVIEW';

alter table listings.listing
    add constraint listing_has_submission_date
        check (status <> 'IN_REVIEW' or submitted_at is not null);

create index listing_waiting_oldest_idx on listings.listing (submitted_at, id)
    where status = 'IN_REVIEW';

create table listings.approved_version (
    listing_id  uuid primary key references listings.listing (id) on delete cascade,
    details     jsonb       not null,
    photo_ids   uuid[]      not null,
    approved_at timestamptz not null default now()
);

create table listings.kept_photo (
    id         uuid primary key,
    listing_id uuid        not null references listings.listing (id),
    kept_at    timestamptz not null default now()
);
