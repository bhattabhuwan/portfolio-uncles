const profileKeys = ['name', 'role', 'availability', 'headline', 'intro', 'about', 'location', 'email', 'phone', 'linkedin', 'github', 'profileImage', 'resume'];
const consultancyKeys = ['consultancyRole', 'consultancyExperience', 'consultancyTitle', 'consultancyIntro', 'consultancyTagline', 'consultancyAbout', 'consultancyApproach', 'consultancyMission', 'consultancyVision', 'consultancyAudience', 'consultancyReasons'];

const text = (value) => (typeof value === 'string' ? value : '');

export async function loadContentTables(sql) {
  const [profile, consultancy, skills, socials, projects, experience, services, tools, resources] = await sql.transaction([
    sql`SELECT * FROM site_profile WHERE id = 1`,
    sql`SELECT * FROM consultancy_profile WHERE id = 1`,
    sql`SELECT name FROM skills ORDER BY position`,
    sql`SELECT type, label, value, icon FROM social_links ORDER BY position`,
    sql`SELECT title, category, description, url, year, image, video FROM projects ORDER BY position`,
    sql`SELECT title, organization, period, description, type FROM experience ORDER BY position`,
    sql`SELECT id, title, description, items FROM services ORDER BY position`,
    sql`SELECT title, description FROM tools ORDER BY position`,
    sql`SELECT title, description, url FROM resources ORDER BY position`
  ]);
  if (!profile.length) return null;
  const p = profile[0];
  const c = consultancy[0] || {};
  return {
    name: p.name, role: p.role, availability: p.availability, headline: p.headline, intro: p.intro, about: p.about,
    location: p.location, email: p.email, phone: p.phone, linkedin: p.linkedin, github: p.github,
    profileImage: p.profile_image, resume: p.resume,
    consultancyRole: c.role ?? '', consultancyExperience: c.experience ?? '', consultancyTitle: c.title ?? '',
    consultancyIntro: c.intro ?? '', consultancyTagline: c.tagline ?? '', consultancyAbout: c.about ?? '',
    consultancyApproach: c.approach ?? '', consultancyMission: c.mission ?? '', consultancyVision: c.vision ?? '',
    consultancyAudience: c.audience ?? '', consultancyReasons: c.reasons ?? '',
    skills: skills.map((row) => row.name),
    socials, projects, experience, services, tools, resources
  };
}

export async function saveContentTables(sql, content) {
  const p = Object.fromEntries(profileKeys.map((key) => [key, text(content[key])]));
  const c = Object.fromEntries(consultancyKeys.map((key) => [key, text(content[key])]));
  const list = (key) => (Array.isArray(content[key]) ? content[key] : []);
  await sql.transaction([
    sql`INSERT INTO site_profile (id, name, role, availability, headline, intro, about, location, email, phone, linkedin, github, profile_image, resume, updated_at)
      VALUES (1, ${p.name}, ${p.role}, ${p.availability}, ${p.headline}, ${p.intro}, ${p.about}, ${p.location}, ${p.email}, ${p.phone}, ${p.linkedin}, ${p.github}, ${p.profileImage}, ${p.resume}, NOW())
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role, availability = EXCLUDED.availability, headline = EXCLUDED.headline,
        intro = EXCLUDED.intro, about = EXCLUDED.about, location = EXCLUDED.location, email = EXCLUDED.email, phone = EXCLUDED.phone,
        linkedin = EXCLUDED.linkedin, github = EXCLUDED.github, profile_image = EXCLUDED.profile_image, resume = EXCLUDED.resume, updated_at = NOW()`,
    sql`INSERT INTO consultancy_profile (id, role, experience, title, intro, tagline, about, approach, mission, vision, audience, reasons, updated_at)
      VALUES (1, ${c.consultancyRole}, ${c.consultancyExperience}, ${c.consultancyTitle}, ${c.consultancyIntro}, ${c.consultancyTagline}, ${c.consultancyAbout}, ${c.consultancyApproach}, ${c.consultancyMission}, ${c.consultancyVision}, ${c.consultancyAudience}, ${c.consultancyReasons}, NOW())
      ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, experience = EXCLUDED.experience, title = EXCLUDED.title, intro = EXCLUDED.intro,
        tagline = EXCLUDED.tagline, about = EXCLUDED.about, approach = EXCLUDED.approach, mission = EXCLUDED.mission, vision = EXCLUDED.vision,
        audience = EXCLUDED.audience, reasons = EXCLUDED.reasons, updated_at = NOW()`,
    sql`DELETE FROM skills`,
    sql`DELETE FROM social_links`,
    sql`DELETE FROM projects`,
    sql`DELETE FROM experience`,
    sql`DELETE FROM services`,
    sql`DELETE FROM tools`,
    sql`DELETE FROM resources`,
    ...list('skills').map((name, i) => sql`INSERT INTO skills (position, name) VALUES (${i}, ${text(name)})`),
    ...list('socials').map((s, i) => sql`INSERT INTO social_links (position, type, label, value, icon) VALUES (${i}, ${text(s.type)}, ${text(s.label)}, ${text(s.value)}, ${text(s.icon)})`),
    ...list('projects').map((x, i) => sql`INSERT INTO projects (position, title, category, description, url, year, image, video)
      VALUES (${i}, ${text(x.title)}, ${text(x.category)}, ${text(x.description)}, ${text(x.url)}, ${text(x.year)}, ${text(x.image)}, ${text(x.video)})`),
    ...list('experience').map((x, i) => sql`INSERT INTO experience (position, title, organization, period, description, type)
      VALUES (${i}, ${text(x.title)}, ${text(x.organization)}, ${text(x.period)}, ${text(x.description)}, ${text(x.type)})`),
    ...list('services').map((x, i) => sql`INSERT INTO services (id, position, title, description, items) VALUES (${text(x.id)}, ${i}, ${text(x.title)}, ${text(x.description)}, ${text(x.items)})`),
    ...list('tools').map((x, i) => sql`INSERT INTO tools (position, title, description) VALUES (${i}, ${text(x.title)}, ${text(x.description)})`),
    ...list('resources').map((x, i) => sql`INSERT INTO resources (position, title, description, url) VALUES (${i}, ${text(x.title)}, ${text(x.description)}, ${text(x.url)})`)
  ]);
}
