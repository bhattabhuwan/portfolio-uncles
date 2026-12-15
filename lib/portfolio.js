import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const defaults = {
  name: 'Narayan Datt Bhatt',
  role: 'Creative thinker & digital maker',
  availability: 'Open to new opportunities',
  headline: 'Thoughtful work. Meaningful impact.',
  intro: 'Welcome to my corner of the internet. This portfolio is a space to share the work, ideas, and experiences that shape what I do.',
  about: 'I believe good work starts with curiosity and grows through collaboration. Add your own story here from the admin dashboard.',
  location: '',
  email: '',
  linkedin: '',
  github: '',
  skills: ['Creative thinking', 'Problem solving', 'Collaboration'],
  projects: [],
  experience: []
};

function dataFile() {
  return process.env.PORTFOLIO_DATA_FILE || path.join(process.cwd(), 'data', 'portfolio.json');
}

export async function readContent() {
  try {
    return JSON.parse(await fs.readFile(/*turbopackIgnore: true*/ dataFile(), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return defaults;
    throw error;
  }
}

export async function writeContent(content) {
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
  const textFields = ['name', 'role', 'availability', 'headline', 'intro', 'about', 'location', 'email', 'linkedin', 'github'];
  const projectFields = ['title', 'category', 'description', 'url', 'year'];
  const experienceFields = ['title', 'organization', 'period', 'description', 'type'];
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'Invalid content.';
  for (const key of textFields) {
    if (typeof value[key] !== 'string' || value[key].length > 5000) return `Invalid ${key}.`;
  }
  if (!value.name.trim() || !value.headline.trim()) return 'Name and headline are required.';
  if (value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) return 'Enter a valid email address.';
  const validUrl = (url) => {
    if (!url) return true;
    try { return ['http:', 'https:'].includes(new URL(url).protocol); } catch { return false; }
  };
  if (!validUrl(value.linkedin) || !validUrl(value.github)) return 'Social links must be full http or https URLs.';
  if (!Array.isArray(value.skills) || value.skills.length > 50 || value.skills.some((s) => typeof s !== 'string' || !s.trim() || s.length > 100)) return 'Invalid skills.';
  for (const [key, fields] of [['projects', projectFields], ['experience', experienceFields]]) {
    if (!Array.isArray(value[key]) || value[key].length > 50) return `Invalid ${key}.`;
    for (const item of value[key]) {
      if (!item || typeof item !== 'object' || fields.some((field) => typeof item[field] !== 'string' || item[field].length > 5000) || !item.title.trim()) return `Invalid ${key} entry.`;
      if (key === 'projects' && !validUrl(item.url)) return 'Project links must be full http or https URLs.';
      if (key === 'experience' && !['Experience', 'Education'].includes(item.type)) return 'Invalid experience type.';
    }
  }
  return null;
}
