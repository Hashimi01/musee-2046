import type { Metadata } from 'next';
import Reservations from './Reservations';

export const metadata: Metadata = {
  title: 'Réservations | Musée 2046',
  description: 'Réserver une visite guidée gratuite, et vérifier chaque nombre de places affiché (Data Detective).',
};

export default function ReservationsPage() {
  return <Reservations />;
}
