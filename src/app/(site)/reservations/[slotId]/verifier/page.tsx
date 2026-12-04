import type { Metadata } from 'next';
import Verifier from './Verifier';

export const metadata: Metadata = {
  title: 'Data Detective : vérifier ce résultat | Musée 2046',
  description: 'D’où vient ce nombre de places libres ? La source, la règle, le contrôle rejoué, la décision et son journal.',
};

export default function VerifierPage() {
  return <Verifier />;
}
