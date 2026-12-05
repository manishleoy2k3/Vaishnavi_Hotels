import { PropertyPage } from "@/app/components/property-page";
import { properties } from "@/app/lib/hotel-data";

export const metadata = { title: "The Vaishnavi Buxar | Premium Hotel in Buxar, Bihar", description: "Discover comfortable and elegant accommodation at The Vaishnavi Buxar with premium rooms, dining, modern amenities, and exceptional hospitality." };

export default function BuxarPage() { return <PropertyPage property={properties.buxar} />; }
