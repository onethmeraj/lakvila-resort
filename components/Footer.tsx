import Image from "next/image";
import { site, whatsappLink } from "@/lib/site";

const stone = "currentColor";

/** The last view: the house on one side, the temple on the other, the road in between. */
export function Footer() {
  const whatsapp = whatsappLink("Ayubowan Lakvila Resort,");
  return (
    <footer className="foot">
      <svg className="foot-skyline" viewBox="0 0 1440 230" preserveAspectRatio="xMidYMax slice" aria-hidden="true" fill={stone}>
        <path d="M0 176c120-22 260-26 420-10s320 18 480 4 360-30 540-8v70H0z" />
        {/* the house, with its low roof and white columns */}
        <path d="M196 128 300 84l104 44 44 14v7H152v-7zM170 149h10v24h-10zM216 149h10v24h-10zM374 149h10v24h-10zM420 149h10v24h-10zM238 146h124v28H238z" />
        {/* trees */}
        <path d="M96 176v-34c-18 2-34-8-34-24 0-13 10-21 21-21 2-16 14-25 28-25 15 0 27 10 29 25 13 0 23 9 23 22 0 15-14 25-33 23h-24v34zM500 176v-26c-15 1-27-7-27-20 0-10 8-17 17-17 2-13 12-20 23-20 13 0 22 8 24 20 10 0 19 8 19 18 0 12-12 20-27 19h-19v26zM888 178v-22c-12 1-22-6-22-16 0-9 6-14 14-14 1-11 9-17 19-17 10 0 18 7 19 17 9 0 15 6 15 14 0 10-9 17-21 16h-16v22zM1340 174v-36c-19 2-36-8-36-25 0-14 11-22 23-22 2-17 15-27 30-27s28 11 30 27c14 0 25 9 25 23 0 16-15 26-35 24h-26v36z" />
        {/* the white stupa of Kiri Vehera */}
        <path d="M1118 6h4l3 44h13l5 22h-46l5-22h13zM1034 150c0-50 34-78 86-78s86 28 86 78zM1016 150h208v11h16v16H1000v-16h16z" />
        {/* a peacock on the road */}
        <path d="M640 172c8-13 24-20 38-18 3-9 1-15-2-21-2-5 1-10 6-10 4 0 6 2 9 5l-6 1c3 9 3 19-1 27-4 7-11 11-18 12l1 9h-3l-2-9-6-1 0 10h-3l-1-11c-20 4-58 10-92 9 30-3 58-7 80-3z" />
      </svg>
      <div className="foot-body">
        <div className="foot-row container-page">
          <h2 className="duo"><span className="duo-small">your comfort,</span> <span className="duo-big">our hospitality.</span></h2>
          <Image src="/logo-matte.png" alt="Lakvila Resort" width={150} height={150} className="foot-logo" />
        </div>
        <div className="foot-cols container-page">
          <div>
            <h3>Find us</h3>
            <p>{site.address.map((line) => <span key={line}>{line}</span>)}</p>
          </div>
          <div>
            <h3>Talk to us</h3>
            <p>
              <a href={`mailto:${site.email}`}>{site.email}</a>
              {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
            </p>
          </div>
          <div>
            <h3>Come any time</h3>
            <p><span>Every day</span><span>Open 24 hours</span></p>
          </div>
          <nav aria-label="Footer">
            <h3>Look around</h3>
            <p>{site.nav.map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}</p>
          </nav>
        </div>
      </div>
    </footer>
  );
}
