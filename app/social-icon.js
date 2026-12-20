import { FaEnvelope, FaFacebookF, FaGithub, FaGlobe, FaInstagram, FaLinkedinIn, FaPhone, FaTelegram, FaTiktok, FaWhatsapp, FaXTwitter, FaYoutube, FaArrowUpRightFromSquare } from 'react-icons/fa6';

const ICONS = {
  email: FaEnvelope,
  phone: FaPhone,
  linkedin: FaLinkedinIn,
  github: FaGithub,
  twitter: FaXTwitter,
  instagram: FaInstagram,
  facebook: FaFacebookF,
  youtube: FaYoutube,
  whatsapp: FaWhatsapp,
  telegram: FaTelegram,
  tiktok: FaTiktok,
  website: FaGlobe,
  other: FaArrowUpRightFromSquare
};

export function SocialIcon({ type, size = 16 }) {
  const Icon = ICONS[type] || ICONS.other;
  return <Icon aria-hidden="true" size={size} style={{ flexShrink: 0 }} />;
}
