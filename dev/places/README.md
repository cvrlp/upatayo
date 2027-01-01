# Places

The regions, provinces, cities, towns, districts and barangays that upatayo knows.

## Where they come from

| What | Source | Licence |
| --- | --- | --- |
| Names, codes and population | [psgc](https://github.com/fish-and-bear/psgc) 2026.4.13.0, a copy by volunteers of the government's Philippine Standard Geographic Code, first quarter of 2026 | [MIT](psgc-license.txt) |
| Positions | The same package, worked out from the [boundaries](https://data.humdata.org/dataset/cod-ab-phl) by OCHA, PSA and NAMRIA | [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/) |
| Positions of the eight new Bangsamoro towns | [Wikidata](https://www.wikidata.org) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |

We shortened some names, such as `City of Makati` to `Makati`. Independent cities belong to the province around them. Barangays without a trusted position use the position of their city.

None of these sources made or approved upatayo.

## Update them

1. Download the newest `.whl` file from [PyPI](https://pypi.org/project/psgc/#files) and unpack it like a zip file.
2. Run this with the full path of its `psgc/data/core` folder:

   ```sh
   pnpm --filter places run update "C:/path/to/psgc/data/core"
   ```

3. Change the version in the table above.

The database gets the new list the next time the backend starts. Places that are no longer on the list stay in the database, because homes may still use them.
