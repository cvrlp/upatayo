import { NotFound } from "@upatayo/web-ui";
import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFoundPage() {
  return (
    <PageFrame>
      <NotFound />
    </PageFrame>
  );
}
