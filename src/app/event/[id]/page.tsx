import { Suspense } from "react";
import { EventScreen } from "@/components/event-screen";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-silver">…</p>}>
      <EventRoute params={params} />
    </Suspense>
  );
}

async function EventRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EventScreen id={id} />;
}
