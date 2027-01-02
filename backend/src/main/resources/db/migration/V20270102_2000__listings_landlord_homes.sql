create index listing_landlord_newest_idx on listings.listing (landlord_account_id, id desc);

drop index listings.listing_landlord_account_id_idx;

create table listings.deleted_photo (
    id         uuid primary key,
    deleted_at timestamptz not null default now()
);

create index deleted_photo_deleted_at_idx on listings.deleted_photo (deleted_at);
