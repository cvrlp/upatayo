"use client";

import type {
  HomeDetails,
  HomeTerms,
  LandlordHomeResponse,
} from "@upatayo/api-client";
import { furnishingLabels, peso, withServiceFee } from "@upatayo/shared";
import { useState } from "react";
import { saveHome } from "@/app/landlord/actions";
import {
  type Barangay,
  BarangayField,
  type City,
  CityField,
} from "./address-fields";
import { AmountField, ChoiceField, CountField, TextField } from "./fields";
import { LocationPicker } from "./location-picker";
import { SaveForm } from "./save-form";
import { Section } from "./section";

type Typed = Omit<HomeDetails, "barangayCode" | "position"> &
  Omit<HomeTerms, "rentCentavos"> &
  Record<string, unknown>;

const furnishings = (
  ["UNFURNISHED", "SEMI_FURNISHED", "FURNISHED"] as const
).map((value) => ({ value, label: furnishingLabels[value] }));
const pets = [
  { value: true, label: "Pets allowed" },
  { value: false, label: "No pets" },
];

interface HomeFormProps {
  home: LandlordHomeResponse;
  mapStyle: string;
}

export function HomeForm({ home: current, mapStyle }: HomeFormProps) {
  const [home] = useState(current);
  const { details, terms } = home;
  const [city, setCity] = useState<City | null>(home.city ?? null);
  const [barangay, setBarangay] = useState<Barangay | null>(
    home.barangay ?? null,
  );
  const [position, setPosition] = useState(details.position ?? null);
  const [rentCentavos, setRentCentavos] = useState(terms.rentCentavos ?? null);

  function save(typed: Typed) {
    return saveHome(
      home.id,
      {
        title: typed.title,
        description: typed.description,
        houseRules: typed.houseRules,
        barangayCode: barangay?.code ?? null,
        streetAddress: typed.streetAddress,
        position,
        bedrooms: typed.bedrooms,
        bathrooms: typed.bathrooms,
        floorAreaSqm: typed.floorAreaSqm,
        furnishing: typed.furnishing,
      },
      {
        rentCentavos,
        depositMonths: typed.depositMonths,
        advanceMonths: typed.advanceMonths,
        availableFrom: typed.availableFrom || null,
        petsAllowed: typed.petsAllowed,
      },
    );
  }

  return (
    <SaveForm<Typed> label="Save" save={save} buttonStaysInView>
      <Section
        title="About the home"
        help="Tell renters what makes this home a good place to live."
      >
        <TextField
          name="title"
          label="Title"
          help="80 characters or fewer, such as Bright studio near the train."
          value={details.title}
        />
        <TextField
          name="description"
          label="Description"
          value={details.description}
          rows={5}
        />
        <div className="grid gap-7 sm:grid-cols-2">
          <CountField
            name="bedrooms"
            label="Bedrooms"
            help="Choose 0 for a studio."
            value={details.bedrooms}
            unit="bedrooms"
            max={10}
          />
          <CountField
            name="bathrooms"
            label="Bathrooms"
            value={details.bathrooms}
            unit="bathrooms"
            min={1}
            max={10}
          />
        </div>
        <AmountField
          name="floorAreaSqm"
          label="Floor area"
          value={details.floorAreaSqm}
          after="sqm"
          decimals={0}
        />
        <ChoiceField
          name="furnishing"
          label="Furniture"
          value={details.furnishing}
          choices={furnishings}
        />
        <TextField
          name="houseRules"
          label="House rules"
          help="Leave this empty if you have none."
          value={details.houseRules}
          rows={3}
        />
      </Section>

      <Section
        title="Address"
        help="Only renters whose viewing you confirm see the street address."
      >
        <CityField
          city={city}
          onChange={(city) => {
            setCity(city);
            setBarangay(null);
            setPosition(null);
          }}
        />
        <BarangayField
          key={city?.code}
          cityCode={city?.code}
          barangay={barangay}
          onChange={(barangay) => {
            setBarangay(barangay);
            setPosition(null);
          }}
        />
        <TextField
          name="streetAddress"
          label="Street address"
          help="Unit, building and street."
          value={details.streetAddress}
        />
        {barangay && (
          <LocationPicker
            key={barangay.code}
            around={barangay}
            position={position}
            onPlace={setPosition}
            styleUrl={mapStyle}
          />
        )}
      </Section>

      <Section
        title="Price"
        help="upatayo adds a service fee for renters who pay online. It is never taken from your rent."
      >
        <div className="grid gap-3">
          <AmountField
            name="rentCentavos"
            label="Monthly rent"
            value={rentCentavos && rentCentavos / 100}
            before="₱"
            decimals={2}
            onChange={(pesos) =>
              setRentCentavos(pesos && Math.round(pesos * 100))
            }
          />
          {rentCentavos ? (
            <p>
              Renters see{" "}
              <strong>
                {peso(withServiceFee(rentCentavos, home.serviceFeeBasisPoints))}
              </strong>{" "}
              a month, service fee included. You receive the full{" "}
              <strong>{peso(rentCentavos)}</strong>.
            </p>
          ) : null}
        </div>
        <div className="grid gap-7 sm:grid-cols-2">
          <CountField
            name="depositMonths"
            label="Security deposit"
            help="Months of rent."
            value={terms.depositMonths}
            unit="months of deposit"
            max={12}
          />
          <CountField
            name="advanceMonths"
            label="Advance rent"
            help="Months of rent."
            value={terms.advanceMonths}
            unit="months of advance rent"
            max={12}
          />
        </div>
        <TextField
          name="availableFrom"
          label="Renters can move in from"
          type="date"
          value={terms.availableFrom}
        />
        <ChoiceField
          name="petsAllowed"
          label="Pets"
          value={terms.petsAllowed}
          choices={pets}
        />
      </Section>
    </SaveForm>
  );
}
