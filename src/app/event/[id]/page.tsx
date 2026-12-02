import type { Metadata } from "next";
import { Suspense } from "react";
import { EventScreen } from "@/components/event-screen";
import { SunLoader } from "@/components/sun-loader";

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let title = "INOTALONE — Сила единства";
  let description =
    "Независимый открытый инструмент сопричастности. Ровно в назначенную секунду откроется 15-секундное окно.";

  if (supabaseUrl && supabaseKey) {
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/events?id=eq.${encodeURIComponent(id)}&select=title,preview,description`,
        {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
          },
          next: { revalidate: 30 },
        },
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{
          title?: string;
          preview?: string;
          description?: string;
        }>;
        const row = rows?.[0];
        if (row?.title) {
          title = `${row.title} — INOTALONE`;
          description = row.preview?.trim() || row.description?.trim() || description;
        }
      }
    } catch {
      // Fallback to default metadata
    }
  }

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      siteName: "INOTALONE",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function EventPage({ params }: Props) {
  const { id } = await params;
  return (
    <Suspense fallback={<SunLoader />}>
      <EventScreen id={id} />
    </Suspense>
  );
}
