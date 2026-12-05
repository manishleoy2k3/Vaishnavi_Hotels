import { PropertyPage } from "@/app/components/property-page";
import { properties } from "@/app/lib/hotel-data";

export const metadata = { title: "The Vaishnavi Deoghar | Luxury Hotel in Deoghar, Jharkhand", description: "Stay at The Vaishnavi Deoghar near Tower Chowk with elegant rooms, dining, Wi-Fi, parking, and warm hospitality." };

export default function DeogharPage() { return <PropertyPage property={properties.deoghar} />; }
