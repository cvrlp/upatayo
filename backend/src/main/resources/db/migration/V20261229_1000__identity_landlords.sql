create table identity.landlord_account (
    id         uuid primary key     default uuidv7(),
    name       text        not null check (char_length(name) between 1 and 120),
    kind       text        not null check (kind in ('INDIVIDUAL', 'PROPERTY_MANAGER')),
    created_at timestamptz not null default now()
);

create table identity.landlord_member (
    landlord_account_id uuid        not null references identity.landlord_account (id),
    user_id             uuid        not null references identity.user_account (id),
    role                text        not null check (role in ('OWNER', 'MEMBER')),
    created_at          timestamptz not null default now(),
    primary key (landlord_account_id, user_id)
);

create index landlord_member_user_id_idx on identity.landlord_member (user_id);
