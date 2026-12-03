import type { Metadata } from "next";
import { RoomList } from "@/components/RoomList";

export const metadata: Metadata = { title: "Les salles · Musée 2046" };

export default function Salles() {
  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Plan du musée</p>
        <h1 className="page-title">Les salles</h1>
      </header>
      <RoomList />
    </div>
  );
}
