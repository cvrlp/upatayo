create index listing_live_newest_idx on listings.listing (published_at desc, id desc)
    where status = 'PUBLISHED';

create index listing_live_barangay_code_idx on listings.listing (barangay_code)
    where status = 'PUBLISHED';

create index listing_live_public_position_idx on listings.listing (public_latitude, public_longitude)
    where status = 'PUBLISHED';
