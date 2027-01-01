create schema if not exists listings;

create function listings.search_text(value text) returns text
    language sql
    immutable
    strict
    parallel safe
return trim(regexp_replace(
    regexp_replace(
        regexp_replace(
            regexp_replace(
                lower(translate(
                    value,
                    'ÁÀÂÄÃÉÈÊËÍÌÎÏÓÒÔÖÕÚÙÛÜÑÇáàâäãéèêëíìîïóòôöõúùûüñç',
                    'AAAAAEEEEIIIIOOOOOUUUUNCaaaaaeeeeiiiiooooouuuunc'
                )),
                '[^a-z0-9]+', ' ', 'g'
            ),
            '\msto\M', 'santo', 'g'
        ),
        '\msta\M', 'santa', 'g'
    ),
    '\mgen\M', 'general', 'g'
));

create collation listings.counting_order (provider = icu, locale = 'en-u-kn');

create table listings.place (
    code          text primary key check (code ~ '^[0-9]{10}$'),
    level         text             not null check (level in ('REGION', 'PROVINCE', 'CITY', 'DISTRICT', 'BARANGAY')),
    name          text             not null,
    label         text             not null,
    official_name text,
    region_code   text             not null references listings.place (code),
    province_code text references listings.place (code),
    city_code     text references listings.place (code),
    district_code text references listings.place (code),
    population    integer          not null check (population >= 0),
    latitude      double precision not null check (latitude between 4 and 21.5),
    longitude     double precision not null check (longitude between 114 and 127),
    search_text   text             not null
        generated always as (listings.search_text(label || ' ' || coalesce(official_name, ''))) stored
);

create index place_city_code_idx on listings.place (city_code);
create index place_district_code_idx on listings.place (district_code);
create index place_province_code_idx on listings.place (province_code);
create index place_region_code_idx on listings.place (region_code);
