create table listings.listing (
    id                  uuid primary key     default uuidv7(),
    landlord_account_id uuid        not null,
    status              text        not null default 'DRAFT'
        check (status in ('DRAFT', 'IN_REVIEW', 'PUBLISHED', 'RENTED', 'PAUSED', 'REMOVED')),
    revision            integer     not null default 1 check (revision > 0),
    title               text check (char_length(title) between 1 and 80),
    description         text check (char_length(description) between 1 and 4000),
    house_rules         text check (char_length(house_rules) between 1 and 2000),
    barangay_code       text references listings.place (code) check (barangay_code !~ '000$'),
    street_address      text check (char_length(street_address) between 1 and 200),
    latitude            double precision check (latitude between 4 and 21.5),
    longitude           double precision check (longitude between 114 and 127),
    public_latitude     double precision,
    public_longitude    double precision,
    rent_centavos       bigint check (rent_centavos between 100000 and 100000000),
    deposit_months      integer check (deposit_months between 0 and 12),
    advance_months      integer check (advance_months between 0 and 12),
    bedrooms            integer check (bedrooms between 0 and 10),
    bathrooms           integer check (bathrooms between 1 and 10),
    floor_area_sqm      integer check (floor_area_sqm between 5 and 1000),
    furnishing          text check (furnishing in ('UNFURNISHED', 'SEMI_FURNISHED', 'FURNISHED')),
    pets_allowed        boolean,
    available_from      date,
    admin_note          text,
    created_at          timestamptz not null default now(),
    published_at        timestamptz,
    constraint listing_position_is_whole
        check (num_nulls(latitude, longitude, public_latitude, public_longitude) in (0, 4)),
    constraint listing_is_complete
        check (status in ('DRAFT', 'REMOVED') or num_nulls(
            title, description, barangay_code, street_address, latitude, rent_centavos, deposit_months,
            advance_months, bedrooms, bathrooms, floor_area_sqm, furnishing, pets_allowed, available_from
        ) = 0),
    constraint listing_has_publishing_date
        check (status not in ('PUBLISHED', 'RENTED', 'PAUSED') or published_at is not null)
);

create index listing_landlord_account_id_idx on listings.listing (landlord_account_id);

create table listings.listing_photo (
    id         uuid primary key     default uuidv7(),
    listing_id uuid        not null references listings.listing (id),
    position   integer     not null check (position >= 0),
    width      integer     not null check (width > 0),
    height     integer     not null check (height > 0),
    created_at timestamptz not null default now(),
    unique (listing_id, position) deferrable
);
