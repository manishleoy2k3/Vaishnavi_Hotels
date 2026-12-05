import {
  FaFacebookF,
  FaInstagram,
  FaWhatsapp,
  FaXTwitter,
} from "react-icons/fa6";
import { getWhatsAppChatUrl, type HotelProperty } from "@/app/lib/hotel-data";

const socialUrls = {
  facebook: "https://www.facebook.com/",
  instagram: "https://www.instagram.com/",
  x: "https://x.com/",
};

export function FooterSocialLinks({
  properties,
}: {
  properties: HotelProperty[];
}) {
  return (
    <div className="footer-socials" role="group" aria-label="Social media">
      {properties.map((property) => (
        <a
          className="footer-socials__icon footer-socials__icon--whatsapp"
          href={getWhatsAppChatUrl(property)}
          key={property.slug}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`WhatsApp ${property.name}`}
          title={`WhatsApp ${property.name}`}
        >
          <FaWhatsapp aria-hidden="true" />
        </a>
      ))}
      <a
        className="footer-socials__icon footer-socials__icon--facebook"
        href={socialUrls.facebook}
        title="Facebook"
        aria-label="Facebook"
        target="_blank"
        rel="noopener noreferrer"
      >
        <FaFacebookF aria-hidden="true" />
      </a>
      <a
        className="footer-socials__icon footer-socials__icon--instagram"
        href={socialUrls.instagram}
        title="Instagram"
        aria-label="Instagram"
        target="_blank"
        rel="noopener noreferrer"
      >
        <FaInstagram aria-hidden="true" />
      </a>
      <a
        className="footer-socials__icon footer-socials__icon--x"
        href={socialUrls.x}
        title="X"
        aria-label="X"
        target="_blank"
        rel="noopener noreferrer"
      >
        <FaXTwitter aria-hidden="true" />
      </a>
    </div>
  );
}
