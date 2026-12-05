export type PropertySlug = "deoghar" | "buxar";

export type HotelProperty = {
  slug: PropertySlug;
  name: string;
  location: string;
  shortName: string;
  description: string;
  address: string;
  phone: string;
  heroImage: string;
  cardImage: string;
  roomImages: { name: string; image: string; details: string; price: string }[];
};

export function getWhatsAppChatUrl(property: Pick<HotelProperty, "name" | "phone">) {
  const phoneNumber = property.phone.replace(/\D/g, "");
  const message = `Hi, I need help with my stay at ${property.name}.`;

  return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
}

export const properties: Record<PropertySlug, HotelProperty> = {
  deoghar: {
    slug: "deoghar",
    name: "The Vaishnavi Deoghar",
    shortName: "Vaishnavi Deoghar",
    location: "Deoghar, Jharkhand",
    description: "A comfortable, elegant base for pilgrimage, family travel, business, and slow mornings in the holy city.",
    address: "R.R. Baxi Road, Near Tower Chowk, Deoghar, Jharkhand - 814112",
    phone: "+91 88776 66600",
    heroImage: "/legacy/hero-deoghar.jpg",
    cardImage: "/legacy/properties/deoghar.jpg",
    roomImages: [
      { name: "Deluxe Room", image: "/legacy/rooms/deoghar-deluxe.jpg", details: "280 sq. ft. · King bed · Sleeps 2-3", price: "₹3,000" },
      { name: "Premium Room", image: "/legacy/rooms/deoghar-premium.jpg", details: "300 sq. ft. · Twin beds · Sleeps 3-4", price: "₹5,000" },
      { name: "Suite Room", image: "/legacy/rooms/deoghar-suite.jpg", details: "400 sq. ft. · King bed · Sleeps 4-5", price: "₹9,000" },
    ],
  },
  buxar: {
    slug: "buxar",
    name: "The Vaishnavi Buxar",
    shortName: "Vaishnavi Buxar",
    location: "Buxar, Bihar",
    description: "Contemporary comfort, spacious rooms, dining, and attentive service for business travellers, families, and leisure guests.",
    address: "Buxar, Bihar, India",
    phone: "+91 73209 22831",
    heroImage: "/legacy/hero-buxar.jpg",
    cardImage: "/legacy/properties/buxar.jpg",
    roomImages: [
      { name: "Deluxe Room", image: "/legacy/rooms/buxar-deluxe.jpg", details: "Comfortable interiors · King bed · Sleeps 2-3", price: "₹3,000" },
      { name: "Premium Room", image: "/legacy/rooms/buxar-premium.jpg", details: "Spacious interiors · Twin beds · Sleeps 3-4", price: "₹5,000" },
      { name: "Suite Room", image: "/legacy/rooms/buxar-suite.jpg", details: "Generous space · King bed · Sleeps 4-5", price: "₹9,000" },
    ],
  },
};
