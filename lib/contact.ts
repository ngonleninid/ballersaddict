import { cms } from "@/lib/cms";

/** The brand's Instagram profile, for following and seeing pieces worn. */
export const INSTAGRAM_URL = cms.settings.instagram_url;
export const INSTAGRAM_DM_URL = cms.settings.instagram_dm_url;

/**
 * Google Maps for the spot the client's map marks, in Bogor. That map shows
 * the same streets and pin as i7 Creative Space's, so this is i7's place link.
 */
export const MAPS_URL = cms.settings.maps_url;

/** Orders go through WhatsApp, on this number. */
export const WHATSAPP_NUMBER = cms.settings.whatsapp_number;

/** A WhatsApp chat with the brand, with `message` typed in and ready to send. */
export function whatsappUrl(message?: string) {
  const chat = `https://wa.me/${WHATSAPP_NUMBER.replace(/\D/g, "")}`;
  return message ? `${chat}?text=${encodeURIComponent(message)}` : chat;
}

/** What Buy now types in: the piece, and its size once one is picked. */
export function orderMessage(name?: string, size?: string | null) {
  if (!name) return "Hi Ballers Addict! I'd like to order.";
  return `Hi Ballers Addict! I'd like to order the ${name}${size ? ` in size ${size}` : ""}.`;
}
