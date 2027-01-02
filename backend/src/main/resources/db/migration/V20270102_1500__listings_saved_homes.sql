create table listings.saved_home (
    user_id    uuid        not null,
    listing_id uuid        not null references listings.listing (id) on delete cascade,
    saved_at   timestamptz not null default now(),
    primary key (user_id, listing_id)
);

create index saved_home_listing_id_idx on listings.saved_home (listing_id);
