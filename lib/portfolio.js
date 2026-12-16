import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { consultancyDefaults } from './consultancy-defaults';
import { getDatabase } from './database';
import { isUploadedMediaUrl } from './media-url';

const defaults = {
  name: 'Narayan Datt Bhatt',
  role: 'Creative thinker & digital maker',
  availability: 'Open to new opportunities',
  headline: 'Thoughtful work. Meaningful impact.',
  intro: 'Welcome to my corner of the internet. This portfolio is a space to share the work, ideas, and experiences that shape what I do.',
  about: 'I believe good work starts with curiosity and grows through collaboration. Add your own story here from the admin dashboard.',
  location: '',
  email: '',
  phone: '',
  linkedin: '',
  github: '',
  Facebook: '',
  Twitter: '',
  Instagram: '',
  profileImage: '',
  resume: '',
  skills: ['Creative thinking', 'Problem solving', 'Collaboration'],
  socials: [],
  projects: [],
  experience: [],
  ...consultancyDefaults
};

export function dataFile() {
  return process.env.PORTFOLIO_DATA_FILE || path.join(process.cwd(), 'data', 'portfolio.json');
}

export function dataDirectory() {
  return path.dirname(dataFile());
}

function normalizeContent(content) {
  const normalized = { ...defaults, ...content };
  return {
    ...normalized,
    projects: normalized.projects.map((project) => ({ image: '', video: '', ...project }))
  };
}

export async function readContent() {
  const sql = getDatabase();
  if (sql) {
    const rows = await sql`SELECT content FROM portfolio_content WHERE id = 1`;
    return normalizeContent(rows[0]?.content || defaults);
  }
  try {
    return normalizeContent(JSON.parse(await fs.readFile(/*turbopackIgnore: true*/ dataFile(), 'utf8')));
  } catch (error) {
    if (error.code === 'ENOENT') return defaults;
    throw error;
  }
}

export async function writeContent(content) {
  const sql = getDatabase();
  if (sql) {
    await sql`INSERT INTO portfolio_content (id, content, updated_at)
      VALUES (1, ${JSON.stringify(content)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET content = EXCLUDED.content, updated_at = NOW()`;
    return;
  }
  const file = dataFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${crypto.randomBytes(8).toString('hex')}.tmp`;
  try {
    await fs.writeFile(temp, JSON.stringify(content, null, 2) + '\n', { flag: 'wx' });
    await fs.rename(temp, file);
  } catch (error) {
    await fs.unlink(temp).catch((cleanupError) => {
      if (cleanupError.code !== 'ENOENT') console.error('Could not remove temporary file:', cleanupError);
    });
    throw error;
  }
}

export function validateContent(value) {
  const textFields = ['name', 'role', 'availability', 'headline', 'intro', 'about', 'location', 'email', 'phone', 'linkedin', 'github'];
  const projectFields = ['title', 'category', 'description', 'url', 'year'];
  const experienceFields = ['title', 'organization', 'period', 'description', 'type'];
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'Invalid content.';
  for (const key of textFields) {
    if (typeof value[key] !== 'string' || value[key].length > 5000) return `Invalid ${key}.`;
  }
  for (const key of ['consultancyRole', 'consultancyExperience', 'consultancyTitle', 'consultancyIntro', 'consultancyTagline', 'consultancyAbout', 'consultancyApproach', 'consultancyMission', 'consultancyVision', 'consultancyAudience', 'consultancyReasons']) {
    if (typeof value[key] !== 'string' || value[key].length > 5000) return `Invalid ${key}.`;
  }
  if (!value.consultancyTitle.trim()) return 'Consultancy headline is required.';
  if (!value.name.trim() || !value.headline.trim()) return 'Name and headline are required.';
  const media = (value, extensions) => isUploadedMediaUrl(value, extensions);
  if (!media(value.profileImage, 'jpg|png|webp') || !media(value.resume, 'pdf')) return 'Invalid profile image or résumé.';
  if (value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) return 'Enter a valid email address.';
  if (value.phone && (!/^\+?[\d ()-]{5,30}$/.test(value.phone) || value.phone.replace(/\D/g, '').length < 5)) return 'Enter a valid phone number.';
  const validUrl = (url) => {
    if (!url) return true;
    try { return ['http:', 'https:'].includes(new URL(url).protocol); } catch { return false; }
  };
  if (!validUrl(value.linkedin) || !validUrl(value.github)) return 'Social links must be full http or https URLs.';
  for (const [key, fields] of [['socials', ['type', 'value', 'label']], ['services', ['id', 'title', 'description', 'items']], ['tools', ['title', 'description']], ['resources', ['title', 'description', 'url']]]) {
    if (!Array.isArray(value[key]) || value[key].length > 50) return `Invalid ${key}.`;
    for (const item of value[key]) {
      const titleField = key === 'socials' ? 'label' : 'title';
      if (!item || typeof item !== 'object' || fields.some((field) => typeof item[field] !== 'string' || item[field].length > 5000) || !item[titleField].trim()) return `Invalid ${key} entry.`;
      if (key === 'socials') {
        if (!['email', 'phone', 'linkedin', 'github', 'twitter', 'instagram', 'facebook', 'website', 'other'].includes(item.type)) return 'Invalid social link type.';
        if (item.type === 'email' && item.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.value)) return 'Enter a valid social email address.';
        if (item.type === 'phone' && item.value && (!/^\+?[\d ()-]{5,30}$/.test(item.value) || item.value.replace(/\D/g, '').length < 5)) return 'Enter a valid social phone number.';
        if (!['email', 'phone'].includes(item.type) && !validUrl(item.value)) return 'Social links must be full http or https URLs.';
      }
      if (key === 'services' && !/^[a-z0-9-]{1,60}$/.test(item.id)) return 'Invalid service ID.';
      if (key === 'resources' && !media(item.url, 'pdf') && !validUrl(item.url)) return 'Resources must be uploaded PDFs or full http or https URLs.';
      if (key === 'resources' && !item.url) return 'A resource needs a file or link.';
    }
  }
  if (new Set(value.services.map((service) => service.id)).size !== value.services.length) return 'Service IDs must be unique.';
  if (!Array.isArray(value.skills) || value.skills.length > 50 || value.skills.some((s) => typeof s !== 'string' || !s.trim() || s.length > 100)) return 'Invalid skills.';
  for (const [key, fields] of [['projects', projectFields], ['experience', experienceFields]]) {
    if (!Array.isArray(value[key]) || value[key].length > 50) return `Invalid ${key}.`;
    for (const item of value[key]) {
      if (!item || typeof item !== 'object' || fields.some((field) => typeof item[field] !== 'string' || item[field].length > 5000) || !item.title.trim()) return `Invalid ${key} entry.`;
      if (key === 'projects' && !validUrl(item.url)) return 'Project links must be full http or https URLs.';
      if (key === 'projects' && (!media(item.image, 'jpg|png|webp') || !media(item.video, 'mp4|webm'))) return 'Invalid project media.';
      if (key === 'experience' && !['Experience', 'Education'].includes(item.type)) return 'Invalid experience type.';
    }
  }
  return null;
}
