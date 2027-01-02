"use client";

import { Form } from "@base-ui/react/form";
import { quietButton } from "@upatayo/web-ui";
import { TextField } from "@upatayo/web-ui/fields";
import { useRouter } from "next/navigation";
import { homeIn } from "@/lib/home-link";

export function OpenHome() {
  const router = useRouter();

  return (
    <Form<{ link: string }>
      className="grid max-w-115 justify-items-start gap-4 *:first:w-full"
      onFormSubmit={({ link }) => router.push(`/homes/${homeIn(link)}`)}
    >
      <TextField
        name="link"
        label="Link to a home"
        help="Paste the address of its page on upatayo to open it here."
        value=""
        validate={(link) =>
          homeIn(String(link)) ? null : "This is not a link to a home."
        }
      />
      <button type="submit" className={quietButton}>
        Open
      </button>
    </Form>
  );
}
