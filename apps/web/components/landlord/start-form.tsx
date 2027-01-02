"use client";

import type { CreateLandlordAccountRequest } from "@upatayo/api-client";
import { TextField } from "@upatayo/web-ui/fields";
import { startAccount } from "@/app/landlord/actions";
import { ChoiceField } from "./fields";
import { SaveForm } from "./save-form";

const kinds: {
  value: CreateLandlordAccountRequest["kind"];
  label: string;
}[] = [
  { value: "INDIVIDUAL", label: "My own homes" },
  { value: "PROPERTY_MANAGER", label: "Homes I manage for others" },
];

export function StartForm() {
  return (
    <SaveForm<CreateLandlordAccountRequest & Record<string, unknown>>
      label="Start"
      save={startAccount}
    >
      <div className="grid max-w-160 gap-7">
        <ChoiceField
          name="kind"
          label="What do you rent out?"
          value={null}
          choices={kinds}
        />
        <TextField
          name="name"
          label="Name"
          help="Your own name or the name of your company."
          value=""
        />
      </div>
    </SaveForm>
  );
}
