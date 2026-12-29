import React, { Suspense } from "react";
import RoomsHero from "../Components/RoomsComponents/RoomsHero";
import RoomsCard from "../Components/RoomsComponents/RoomsCard";

export default function RoomsPage() {
  return (
    <div>
      <RoomsHero />
      <Suspense fallback={null}>
        <RoomsCard />
      </Suspense>
    </div>
  );
}
