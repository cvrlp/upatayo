"use client";

import { Combobox } from "@base-ui/react/combobox";
import { input } from "@upatayo/web-ui";
import { FieldFrame } from "@upatayo/web-ui/fields";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useState,
} from "react";
import { option, panel } from "../panel";
import { SHORTEST_QUERY, useFoundPlaces } from "../use-found-places";

export interface City {
  code: string;
  label: string;
}

export interface Barangay {
  code: string;
  name: string;
  latitude: number;
  longitude: number;
}

interface CityFieldProps {
  city: City | null;
  onChange: (city: City | null) => void;
}

export function CityField({ city, onChange }: CityFieldProps) {
  const [query, setQuery] = useState("");
  const { places, failed, upToDate } = useFoundPlaces(query.trim());
  const cities = places?.filter(
    ({ level }) => level === "CITY" || level === "DISTRICT",
  );

  return (
    <FieldFrame name="city" label="City or town">
      <Combobox.Root<City>
        items={cities ?? []}
        filter={null}
        autoHighlight
        defaultValue={city}
        isItemEqualToValue={isSame}
        itemToStringLabel={({ label }) => label}
        onValueChange={onChange}
        onInputValueChange={(text, { reason }) => {
          if (reason === "input-change") setQuery(text);
        }}
      >
        <Combobox.Input
          className={input}
          placeholder="Search a city or town"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !upToDate) {
              event.preventDefault();
              event.preventBaseUIHandler();
            }
          }}
        />
        <Options
          label="Cities and towns"
          advice={adviceFor(query.trim(), failed, cities !== undefined)}
        >
          {({ code, label }: City) => (
            <Combobox.Item
              key={code}
              value={{ code, label }}
              className={option}
            >
              {label}
            </Combobox.Item>
          )}
        </Options>
      </Combobox.Root>
    </FieldFrame>
  );
}

interface BarangayFieldProps {
  cityCode: string | undefined;
  barangay: Barangay | null;
  onChange: (barangay: Barangay | null) => void;
}

export function BarangayField({
  cityCode,
  barangay,
  onChange,
}: BarangayFieldProps) {
  const { barangays, failed, load } = useBarangays(cityCode);

  return (
    <FieldFrame
      name="barangayCode"
      label="Barangay"
      disabled={!cityCode}
      validate={(value) => (cityCode && !value ? "Choose a barangay." : null)}
    >
      <Combobox.Root<Barangay>
        items={barangays ?? []}
        autoHighlight
        defaultValue={barangay}
        isItemEqualToValue={isSame}
        itemToStringLabel={({ name }) => name}
        onValueChange={onChange}
        onOpenChange={(open) => {
          if (open && failed) load();
        }}
      >
        <Combobox.Input
          className={input}
          placeholder={
            cityCode ? "Search a barangay" : "Choose a city or town first"
          }
        />
        <Options
          label="Barangays"
          advice={
            failed
              ? "The barangays could not be loaded. Please try again."
              : barangays && "No barangay with this name. Check the spelling."
          }
        >
          {(barangay: Barangay) => (
            <Combobox.Item
              key={barangay.code}
              value={barangay}
              className={option}
            >
              {barangay.name}
            </Combobox.Item>
          )}
        </Options>
      </Combobox.Root>
    </FieldFrame>
  );
}

interface OptionsProps {
  label: string;
  advice: ReactNode;
  children: ComponentProps<typeof Combobox.List>["children"];
}

function Options({ label, advice, children }: OptionsProps) {
  return (
    <Combobox.Portal>
      <Combobox.Positioner
        className="z-20"
        sideOffset={8}
        collisionPadding={16}
      >
        <Combobox.Popup
          className={`${panel} max-h-[min(22rem,var(--available-height))]! w-(--anchor-width)!`}
        >
          <Combobox.Empty className="text-quiet">
            {advice && <p className="px-4 py-2.5">{advice}</p>}
          </Combobox.Empty>
          <Combobox.List className="outline-none" aria-label={label}>
            {children}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  );
}

function adviceFor(query: string, failed: boolean, found: boolean) {
  if (query.length < SHORTEST_QUERY)
    return "Type the name of the city or town.";
  if (failed) return "The search did not work. Please try again.";
  return found && "No city or town with this name. Check the spelling.";
}

function isSame(one: { code: string }, other: { code: string }) {
  return one.code === other.code;
}

function useBarangays(cityCode: string | undefined) {
  const [attempt, setAttempt] = useState(1);
  const [barangays, setBarangays] = useState<Barangay[] | null>(null);
  const [failedAttempt, setFailedAttempt] = useState(0);

  useEffect(() => {
    if (!cityCode) return;
    const request = new AbortController();
    fetch(`/api/places/${cityCode}/barangays`, { signal: request.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Status ${response.status}`);
        setBarangays(await response.json());
      })
      .catch(() => {
        if (!request.signal.aborted) setFailedAttempt(attempt);
      });
    return () => request.abort();
  }, [cityCode, attempt]);

  return {
    barangays,
    failed: failedAttempt === attempt,
    load: () => setAttempt((attempt) => attempt + 1),
  };
}
