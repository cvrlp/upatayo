"use client";

import type {
  HomeDetails,
  HomeTerms,
  LandlordHomeResponse,
  Problem,
} from "@upatayo/api-client";
import { furnishingLabels, peso, withServiceFee } from "@upatayo/shared";
import { TextField } from "@upatayo/web-ui/fields";
import Link from "next/link";
import { useState } from "react";
import {
  deletePhoto,
  deleteProof,
  orderPhotos,
  saveHome,
} from "@/app/landlord/actions";
import { needsNewApproval } from "@/lib/home-changes";
import { sendFile } from "@/lib/send-file";
import { createUploadList } from "@/lib/upload-list";
import {
  type Barangay,
  BarangayField,
  type City,
  CityField,
} from "./address-fields";
import { AmountField, ChoiceField, CountField } from "./fields";
import { FileEditor } from "./file-editor";
import { LocationPicker } from "./location-picker";
import { PhotoEditor } from "./photo-editor";
import { SaveForm } from "./save-form";
import { Section } from "./section";

type Typed = Omit<HomeDetails, "barangayCode" | "position"> &
  Omit<HomeTerms, "rentCentavos"> &
  Record<string, unknown>;

const identityPage = "/landlord/verification";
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
  mayChange: () => Promise<boolean>;
  onSend: () => Promise<Problem | null>;
}

export function HomeForm({
  home: current,
  mapStyle,
  mayChange,
  onSend,
}: HomeFormProps) {
  const [home] = useState(current);
  const locked = current.status === "IN_REVIEW";
  const isDraft = current.status === "DRAFT";
  const [photos] = useState(() =>
    createUploadList(
      home.photos,
      {
        send: (file, onProgress) =>
          sendFile(`/api/uploads/homes/${home.id}/photos`, file, onProgress),
        order: (ids) => orderPhotos(home.id, ids),
        remove: (id) => deletePhoto(home.id, id),
      },
      { name: "photo", most: 20 },
    ),
  );
  const [proof] = useState(() =>
    createUploadList(
      home.proof,
      {
        send: (file, onProgress) =>
          sendFile(`/api/uploads/homes/${home.id}/proof`, file, onProgress),
        remove: (id) => deleteProof(home.id, id),
      },
      { name: "file", most: 10 },
    ),
  );
  const { details, terms } = home;
  const [city, setCity] = useState<City | null>(home.city ?? null);
  const [barangay, setBarangay] = useState<Barangay | null>(
    home.barangay ?? null,
  );
  const [position, setPosition] = useState(details.position ?? null);
  const [rentCentavos, setRentCentavos] = useState(terms.rentCentavos ?? null);

  const detailsOf = (typed: Typed): HomeDetails => ({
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
  });

  const termsOf = (typed: Typed): HomeTerms => ({
    rentCentavos,
    depositMonths: typed.depositMonths,
    advanceMonths: typed.advanceMonths,
    availableFrom: typed.availableFrom || null,
    petsAllowed: typed.petsAllowed,
  });

  async function send() {
    const lists = Object.entries({ photos, proof });
    const unfinished = lists.flatMap(([part, list]) => {
      const text = list.unfinished();
      return text ? [[part, text]] : [];
    });
    const problem =
      unfinished.length > 0
        ? { errors: Object.fromEntries(unfinished) }
        : await onSend();
    for (const [part, list] of lists) {
      const text = problem?.errors?.[part];
      if (text) list.report(text);
    }
    if (city || !problem?.errors?.barangayCode) return problem;
    return { errors: { ...problem?.errors, city: "Choose a city or town." } };
  }

  return (
    <SaveForm<Typed>
      label="Save"
      save={(typed) => saveHome(home.id, detailsOf(typed), termsOf(typed))}
      maySave={async (typed) =>
        !needsNewApproval(current, detailsOf(typed)) || mayChange()
      }
      send={isDraft ? send : undefined}
      links={{
        identity: (
          <Link className="font-semibold underline" href={identityPage}>
            Send your ID
          </Link>
        ),
      }}
      locked={locked}
      buttonStaysInView
    >
      <Section
        title="Photos"
        help="Renters look at these before anything else. Add 3 to 20 photos and drag them into the order you like. They are saved at once."
      >
        <PhotoEditor list={photos} locked={locked} mayChange={mayChange} />
      </Section>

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
            locked={locked}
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

      {(isDraft || current.proof.length > 0) && (
        <Section
          title="Proof"
          help="Show us that you may rent this home out. Add a land title, a tax declaration, or a contract or letter from the owner."
        >
          <FileEditor list={proof} locked={!isDraft} />
        </Section>
      )}
    </SaveForm>
  );
}
