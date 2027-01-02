create table identity.verification (
    landlord_account_id uuid primary key references identity.landlord_account (id),
    status              text        not null check (status in ('WAITING', 'VERIFIED', 'RETURNED')),
    revision            integer     not null default 1,
    sent_at             timestamptz not null default now(),
    decided_at          timestamptz,
    reason              text check (char_length(reason) between 10 and 1000),
    check ((status = 'WAITING') = (decided_at is null)),
    check ((status = 'RETURNED') = (reason is not null))
);

create index verification_waiting_oldest_idx on identity.verification (sent_at, landlord_account_id)
    where status = 'WAITING';
