import { Ayubowan } from "@/components/Ayubowan";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { HouseStage } from "@/components/house/HouseStage";
import { JsonLd } from "@/components/JsonLd";
import { Kataragama } from "@/components/Kataragama";
import { Visit } from "@/components/map/Visit";
import { Rooms } from "@/components/Rooms";
import { PlanStay } from "@/components/stay/PlanStay";
import { site } from "@/lib/site";

export default function HomePage() {
  return (
    <>
      <Header />
      <main>
        <HouseStage />
        <Ayubowan />
        <Rooms />
        <Kataragama />
        <Visit />
        <PlanStay />
      </main>
      <Footer />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "LodgingBusiness",
          name: site.name,
          description: site.description,
          url: site.url,
          email: site.email,
          image: `${site.url}/photos/house-front.webp`,
          logo: `${site.url}/logo.png`,
          address: { "@type": "PostalAddress", streetAddress: "Sithulpavva road, Bodhirajapura", addressLocality: "Kataragama", addressCountry: "LK" },
          openingHours: "Mo-Su 00:00-23:59",
        }}
      />
    </>
  );
}
