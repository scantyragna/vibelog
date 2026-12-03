export type DemoStore = {
  slug: string;
  name: string;
  industry: "food" | "retail" | "beauty";
  industryLabel: string;
  descriptor: string;
  headline: string;
  description: string;
  image: string;
  imageAlt: string;
  primary: string;
  accent: string;
  products: {
    name: string;
    detail: string;
    price: string;
    image: string;
    imageAlt: string;
  }[];
};

const MORROW_BAKEHOUSE: DemoStore = {
  slug: "morrow-bakehouse",
  name: "Morrow Bakehouse",
  industry: "food",
  industryLabel: "Food & drink",
  descriptor: "A neighborhood bakery",
  headline: "A slower kind of morning.",
  description:
    "Small-batch bread, laminated pastries and something good for the walk home.",
  image: "/images/storefronts/bakery.jpg",
  imageAlt: "Freshly baked artisan loaves arranged on a dark bakery counter",
  primary: "#c54435",
  accent: "#f2b830",
  products: [
    {
      name: "Country sourdough",
      detail: "Naturally leavened · 800 g",
      price: "GH₵45",
      image: "/images/storefronts/bakery.jpg",
      imageAlt: "Country loaves with a crisp, flour-dusted crust",
    },
    {
      name: "Morning bun",
      detail: "Cinnamon · orange sugar",
      price: "GH₵18",
      image: "/images/products/morning-bun.svg",
      imageAlt: "Illustration of a cinnamon morning bun",
    },
    {
      name: "Coffee & pastry",
      detail: "A good start, together",
      price: "GH₵32",
      image: "/images/products/coffee-pastry.svg",
      imageAlt: "Illustration of coffee and a flaky pastry",
    },
  ],
};

export const FEATURED_DEMO_STORE = MORROW_BAKEHOUSE;

export type DemoOrder = {
  number: string;
  customer: string;
  item: string;
  total: string;
  status: string;
};

export const DEMO_OWNER_ORDERS: DemoOrder[] = [
  {
    number: "#MB-208",
    customer: "Jordan Lee",
    item: "Country sourdough · 1 item",
    total: "GH₵45",
    status: "New request",
  },
  {
    number: "#MB-207",
    customer: "Sam Rivera",
    item: "Morning bun · 2 items",
    total: "GH₵36",
    status: "Reviewing",
  },
];

export const DEMO_STORES: DemoStore[] = [
  MORROW_BAKEHOUSE,
  {
    slug: "fable-objects",
    name: "Fable Objects",
    industry: "retail",
    industryLabel: "Retail & home",
    descriptor: "Useful things, chosen well",
    headline: "Make room for the everyday.",
    description:
      "Thoughtful pieces for the little rituals that make a place feel like yours.",
    image: "/images/storefronts/homegoods.jpg",
    imageAlt: "Handmade ceramic tableware displayed on a wooden shelf",
    primary: "#3158cf",
    accent: "#e88ab2",
    products: [
      {
        name: "Stoneware cup",
        detail: "Hand-finished · two glazes",
        price: "GH₵280",
        image: "/images/products/mug.svg",
        imageAlt: "Illustration of a handthrown stoneware mug",
      },
      {
        name: "Linen table runner",
        detail: "Washed flax · 180 cm",
        price: "GH₵520",
        image: "/images/products/runner.svg",
        imageAlt: "Illustration of a folded linen table runner",
      },
      {
        name: "Sunday candle",
        detail: "Cedar · bergamot · 45 hours",
        price: "GH₵185",
        image: "/images/products/candle.svg",
        imageAlt: "Illustration of an amber candle",
      },
    ],
  },
  {
    slug: "juniper-hair-studio",
    name: "Juniper Hair Studio",
    industry: "beauty",
    industryLabel: "Beauty & hair",
    descriptor: "A neighborhood hair studio",
    headline: "Feel like yourself, only fresher.",
    description:
      "Thoughtful cuts, lived-in color and a little more time to feel looked after.",
    image: "/images/storefronts/beauty.jpg",
    imageAlt: "Bright, welcoming hair studio with styling chairs and large mirrors",
    primary: "#6849b8",
    accent: "#ed8aae",
    products: [
      {
        name: "The shape-up",
        detail: "Cut, wash & considered finish",
        price: "From GH₵280",
        image: "/images/storefronts/beauty.jpg",
        imageAlt: "A bright neighborhood hair studio",
      },
      {
        name: "Soft dimension",
        detail: "Color shaped around you",
        price: "From GH₵650",
        image: "/images/storefronts/beauty.jpg",
        imageAlt: "A bright neighborhood hair studio",
      },
      {
        name: "A little reset",
        detail: "Scalp ritual · 30 minutes",
        price: "GH₵180",
        image: "/images/storefronts/beauty.jpg",
        imageAlt: "A bright neighborhood hair studio",
      },
    ],
  },
];

export function getDemoStore(slug: string): DemoStore | undefined {
  return DEMO_STORES.find((store) => store.slug === slug);
}
