import type { Metadata } from 'next';
import { Suspense } from 'react';
import { slots } from '@/data/slots';
import Verifier from './Verifier';

export const metadata: Metadata = {
  title: 'Data Detective : vérifier ce résultat | Musée 2046',
  description: 'D’où vient ce nombre de places libres ? La source, la règle, le contrôle rejoué, la décision et son journal.',
};

// The 5 slots are known at build time: each verifier page is prerendered (no useParams in the client).
export function generateStaticParams() {
  return slots.map((s) => ({ slotId: s.id }));
}

async function SlotVerifier({ params }: { params: Promise<{ slotId: string }> }) {
  const { slotId } = await params;
  return <Verifier slotId={decodeURIComponent(slotId)} />;
}

export default function VerifierPage({ params }: PageProps<'/reservations/[slotId]/verifier'>) {
  return (
    <Suspense>
      <SlotVerifier params={params} />
    </Suspense>
  );
}
