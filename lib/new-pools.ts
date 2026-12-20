// The new hotel pools in "The Best New Hotel Pools of 2026", one card each.
// Hotels here aren't in the rankings yet, so each card books through getHotelBookingUrl.
// Each `image` is a real photo from the hotel's own site or press room (Dec 2026).
// A card without one shows no photo, never a stand-in.

export interface NewPool {
  name: string
  place: string
  /** When the hotel (or the new pool) opened, as readers should see it */
  opened: string
  /** The pool itself, in a few short facts */
  facts: string[]
  /** For the booking search */
  hotel: { name: string; address: string; lat: number; lng: number }
  /** Real photo under /public/images/pools/, when we have one */
  image?: string
  imageCredit?: string
  /** The hotel's own page, only when checked */
  officialUrl?: string
}

export const newPools: Record<string, NewPool> = {
  "lake-como-edition": {
    name: "The Lake Como EDITION",
    place: "Cadenabbia, Lake Como, Italy",
    opened: "Opened in 2026",
    facts: [
      "A pool that floats on the lake itself",
      "Seasonal: closed for winter, back in March 2027",
    ],
    hotel: { name: "The Lake Como EDITION", address: "Via Regina 41, 22011 Griante CO, Italy", lat: 45.996, lng: 9.236 },
    image: "/images/pools/pool-lake-como-edition.jpg",
    imageCredit: "The Lake Como EDITION",
    officialUrl: "https://www.marriott.com/en-us/hotels/mille/overview/",
  },
  amanvari: {
    name: "Amanvari",
    place: "East Cape, Baja California Sur, Mexico",
    opened: "Opened August 2026",
    facts: [
      "A main pool and an infinity pool facing the Sea of Cortez",
      "A heated private pool at every one of its 18 casitas",
    ],
    hotel: { name: "Amanvari", address: "Costa Palmas, East Cape, Baja California Sur, Mexico", lat: 23.58, lng: -109.58 },
    image: "/images/pools/pool-amanvari.jpg",
    imageCredit: "Aman",
  },
  "lurzerhof-sky-spa": {
    name: "Hotel Lürzerhof",
    place: "Untertauern, Salzburg, Austria",
    opened: "New Sky Spa pool, July 2026",
    facts: [
      "A heated 20 m infinity pool that cantilevers out over the valley",
      "The Sky Spa is for adults only",
    ],
    hotel: { name: "Hotel Lürzerhof", address: "Dorfstraße 23, 5561 Untertauern, Austria", lat: 47.3, lng: 13.5 },
    image: "/images/pools/pool-lurzerhof.jpg",
    imageCredit: "Hotel Lürzerhof",
  },
  "pinnacle-kigali": {
    name: "The Pinnacle Kigali",
    place: "Kigali, Rwanda",
    opened: "Opened January 2026",
    facts: [
      "A saltwater infinity pool on a hilltop over the city",
      "Just nine rooms at the hotel",
    ],
    hotel: { name: "The Pinnacle Kigali", address: "Kigali, Rwanda", lat: -1.99, lng: 30.07 },
    image: "/images/pools/pool-pinnacle-kigali.jpg",
    imageCredit: "The Pinnacle Kigali",
  },
  "erema-milos": {
    name: "Eréma",
    place: "Milos, Greece",
    opened: "Opened June 2026",
    facts: [
      "An infinity pool by the bar, looking out to sea",
      "Every one of the 41 suites has its own private pool",
      "Summer season only, like most of the Cyclades",
    ],
    hotel: { name: "Eréma Milos", address: "Milos, Greece", lat: 36.67, lng: 24.49 },
    image: "/images/pools/pool-erema-milos.jpg",
    imageCredit: "Eréma",
  },
  "four-seasons-mykonos": {
    name: "Four Seasons Mykonos",
    place: "Kalo Livadi, Mykonos, Greece",
    opened: "Opened June 2026",
    facts: [
      "Two infinity pools above Kalo Livadi beach",
      "Summer season only, like most of the Cyclades",
    ],
    hotel: { name: "Four Seasons Mykonos", address: "Kalo Livadi, Mykonos, Greece", lat: 37.425, lng: 25.405 },
    image: "/images/pools/pool-four-seasons-mykonos.jpg",
    imageCredit: "Four Seasons",
  },
  "airelles-palladio": {
    name: "Airelles Palladio Venice",
    place: "Giudecca, Venice, Italy",
    opened: "Opened April 2026",
    facts: [
      "A heated 25 m pool in the garden",
      "A second pool indoors, for the cold months",
    ],
    hotel: { name: "Airelles Venice Palladio", address: "Giudecca, Venice, Italy", lat: 45.426, lng: 12.333 },
    image: "/images/pools/pool-airelles-palladio.jpg",
    imageCredit: "Airelles",
  },
  "fouquets-mykonos": {
    name: "Fouquet's Mykonos",
    place: "Paraga, Mykonos, Greece",
    opened: "Opened June 2026",
    facts: [
      "Infinity pools over Paraga Beach",
      "An indoor pool carved into the rock",
      "Summer season only, like most of the Cyclades",
    ],
    hotel: { name: "Fouquet's Mykonos", address: "Paraga, Mykonos, Greece", lat: 37.416, lng: 25.343 },
    image: "/images/pools/pool-fouquets-mykonos.jpg",
    imageCredit: "Fouquet's Mykonos",
  },
  "six-senses-london": {
    name: "Six Senses London",
    place: "Bayswater, London, England",
    opened: "Opened March 2026",
    facts: [
      "A 20 m indoor magnesium pool in the spa",
      "Open all year, whatever London's weather does",
    ],
    hotel: { name: "Six Senses London", address: "The Whiteley, Queensway, London, United Kingdom", lat: 51.513, lng: -0.188 },
    image: "/images/pools/pool-six-senses-london.jpg",
    imageCredit: "Six Senses",
  },
  "conrad-athens": {
    name: "Conrad Athens The Ilisian",
    place: "Athens, Greece",
    opened: "Opened April 2026",
    facts: [
      "The Oasis, an outdoor pool with a garden around it",
      "On Vasilissis Sofias, in the middle of the city",
    ],
    hotel: { name: "Conrad Athens The Ilisian", address: "Vasilissis Sofias 46, Athens 115 28, Greece", lat: 37.976, lng: 23.746 },
    image: "/images/pools/pool-conrad-athens.jpg",
    imageCredit: "Conrad Athens",
  },
}
