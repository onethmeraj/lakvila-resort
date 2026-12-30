import type { GroupType, Reason } from "./booking";

/** Page copy. Every claim here comes from the owner's text or photos, or from a source listed in README.md. */

/** Said one at a time while the house turns. One line for each stop after the welcome. */
export const walk = [
  { title: "come up the steps.", text: "Amber brick, white columns and a red roof between the trees. We are glad you came." },
  { title: "take any chair.", text: "The veranda runs all the way down the side of the house. Fans above you, trees in front of you." },
  { title: "stay up late.", text: "There is no busy lobby here. Just your people, the lamps and the garden." },
] as const;

export const rooms = [
  { title: "This is the real one", text: "The model was close, no?", photo: "/photos/house-front.webp", width: 1280, height: 720, alt: "The front of Lakvila Resort with its red roof, amber brick walls and white columns" },
  { title: "Three big beds, one room", text: "Nobody sleeps far from the children.", photo: "/photos/room-three-beds.webp", width: 720, height: 1280, alt: "A large room with three timber beds and an amber brick wall" },
  { title: "Cool all night", text: "Air conditioning, and a fan if you like one.", photo: "/photos/room-fan.webp", width: 720, height: 1280, alt: "Two timber beds under a ceiling fan and an air conditioner" },
  { title: "Solid timber beds", text: "White sheets and plenty of pillows.", photo: "/photos/room-two-beds.webp", width: 720, height: 1280, alt: "Two dark timber beds with white sheets" },
  { title: "The long veranda", text: "Everyone ends up here.", photo: "/photos/veranda.webp", width: 720, height: 1280, alt: "The long tiled veranda with trees outside" },
  { title: "Water by the door", text: "The first sound you hear when you arrive.", photo: "/photos/fountain-door.webp", width: 720, height: 1280, alt: "A stone fountain between two wooden doors" },
  { title: "Green stone bathrooms", text: "A wide basin and a lit mirror.", photo: "/photos/bath-basin.webp", width: 720, height: 1280, alt: "A white basin against green and white stone tiles" },
  { title: "Two kinds of shower", text: "One overhead and one in your hand.", photo: "/photos/bath-shower.webp", width: 720, height: 1280, alt: "A shower with green and white stone tiles" },
  { title: "A corner to get ready", text: "A full length mirror and a stool.", photo: "/photos/dressing-corner.webp", width: 720, height: 1280, alt: "A dressing table with a tall mirror and a wooden stool" },
  { title: "A kitchen in the house", text: "A sink, a kettle and a long counter.", photo: "/photos/kitchen.webp", width: 720, height: 1280, alt: "A kitchen with a marble counter and a red spice shelf" },
];

/** credit is shown under the photo. Those photos belong to someone else and need permission before launch. */
export const festivalPhotos = [
  { photo: "/photos/festival-dancer.webp", alt: "A smiling dancer in a gold crown and white costume, arms open", text: "The dancers. They come out at night, with the drums behind them.", focus: "33% 40%", credit: "Photo: Chathura Anuradha Photography" },
  { photo: "/photos/temple-elephant.webp", alt: "A tusker with flowers on its forehead, seen from below", text: "The elephants. They carry the sacred casket.", focus: "50% 15%", credit: "" },
  { photo: "/photos/kiri-vehera.webp", alt: "People in white climbing the steps to a great white stupa under a blue sky", text: "The temple. Most people wear white and bring flowers.", focus: "50% 50%", credit: "", wide: true },
];

interface PlaceEntry {
  id: string;
  name: string;
  km: string;
  minutes: number;
  text: string;
  icon: string;
  side: "left" | "top" | "bottom";
  /** Shown in the pin while the place is chosen. */
  photo?: string;
}

/** Distances and times are by road from the house, checked against Google Maps in December 2026. */
export const places = [
  { id: "devalaya", name: "Kataragama temple", km: "4", minutes: 12, text: "The reason most people make the journey. Buddhists, Hindus, Muslims and the Vedda people all pray here.", icon: "gate", side: "left", photo: "/photos/devalaya-gate.webp" },
  { id: "kiri-vehera", name: "Kiri Vehera", km: "5.5", minutes: 15, text: "The great white stupa in the same sacred city.", icon: "stupa", side: "top", photo: "/photos/kiri-vehera.webp" },
  { id: "vedahiti-kanda", name: "Vedahiti Kanda", km: "7.5", minutes: 22, text: "The hill where, people say, the god of Kataragama first lived.", icon: "hill", side: "bottom" },
  { id: "sella-kataragama", name: "Sella Kataragama", km: "9", minutes: 17, text: "Small shrines beside the river, a little way out of town.", icon: "river", side: "top" },
  { id: "katagamuwa-gate", name: "Yala, Katagamuwa gate", km: "9", minutes: 24, text: "Our nearest way into the park. Leopards, elephants and wild peacocks.", icon: "tree", side: "bottom" },
  { id: "sithulpavva", name: "Sithulpavva", km: "14", minutes: 35, text: "An ancient rock temple in the forest. Our road is named after it.", icon: "rock", side: "top" },
  { id: "tissamaharama", name: "Tissamaharama", km: "20", minutes: 33, text: "An old stupa and a wide lake. Go in the evening.", icon: "stupa", side: "top" },
] as const satisfies readonly PlaceEntry[];

export type Place = (typeof places)[number];

export const groups: { label: string; value: GroupType; people: number; text: string }[] = [
  { label: "our family", value: "a family", people: 6, text: "Then take the room with three big beds. There is a kitchen for when someone gets hungry." },
  { label: "my friends", value: "a group of friends", people: 8, text: "Then pull the chairs together on the veranda. Fans on, lamps lit and nowhere to be." },
  { label: "just us two", value: "a couple", people: 2, text: "Then it is a cool room, a slow morning and the sound of water by the door." },
  { label: "a temple group", value: "a group of pilgrims", people: 12, text: "Then come at any hour. Wash, rest and leave for the temple fresh." },
];

export const reasons: { label: string; value: Reason }[] = [
  { label: "the temple", value: "the temple" },
  { label: "a quiet break", value: "a quiet break" },
  { label: "Yala", value: "Yala" },
  { label: "a family get together", value: "a family get together" },
];
