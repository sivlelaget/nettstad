/**
 * Structured data (JSON-LD, schema.org) for search engines. Only facts that are fields in the content:
 * nothing about Per Sivle from outside the repo (CLAUDE.md, rule 1), and dates only from fixed fields
 * (rule 3). Unknown values are left out, never guessed.
 *
 * Builders return plain objects; JsonLd.astro writes them into the page. Absolute addresses need the
 * site address (Netlify's URL at build time), so every builder takes it as `site`.
 */
import { site as siteConfig } from '../site.config';
import { TEKSTTYPE, type Teksttype } from './content';

export type JsonLdObjekt = Record<string, unknown>;

const abs = (sti: string, site: URL) => new URL(sti, site).href;
const orgId = (site: URL) => abs('/#organisasjon', site);
/** Short reference to the society, complete enough to be understood on pages without the full object. */
const orgRef = (site: URL) => ({ '@type': 'Organization', '@id': orgId(site), name: siteConfig.name, url: abs('/', site) });

/** Removes undefined, null, empty strings and empty arrays, so the output only holds known facts. */
function rydd<T extends JsonLdObjekt>(o: T): T {
  return Object.fromEntries(
    Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)),
  ) as T;
}

/** The society itself. Shown on the front page; other pages refer to it by @id. */
export function organisasjon(
  site: URL,
  opt: { epost?: string; orgnr?: string; logo?: string; sameAs?: string[] },
): JsonLdObjekt {
  return rydd({
    '@type': 'Organization',
    '@id': orgId(site),
    name: siteConfig.name,
    url: abs('/', site),
    description: siteConfig.description,
    email: opt.epost,
    logo: opt.logo,
    // Norwegian organisation number (Brønnøysundregistra).
    identifier: opt.orgnr
      ? { '@type': 'PropertyValue', propertyID: 'orgnr', value: opt.orgnr }
      : undefined,
    sameAs: opt.sameAs?.filter(Boolean),
  });
}

export function nettstad(site: URL): JsonLdObjekt {
  return {
    '@type': 'WebSite',
    '@id': abs('/#nettstad', site),
    name: siteConfig.name,
    url: abs('/', site),
    inLanguage: siteConfig.lang,
    publisher: orgRef(site),
  };
}

export function artikkel(
  site: URL,
  a: { sti: string; tittel: string; samandrag?: string; publisert?: string; bilete?: string; lang: string },
): JsonLdObjekt {
  return rydd({
    '@type': 'Article',
    headline: a.tittel,
    description: a.samandrag,
    datePublished: a.publisert,
    image: a.bilete,
    inLanguage: a.lang,
    url: abs(a.sti, site),
    mainEntityOfPage: abs(a.sti, site),
    author: orgRef(site),
    publisher: orgRef(site),
  });
}

const SCHEMATYPE: Partial<Record<Teksttype, string>> = {
  dikt: 'https://schema.org/Poem',
  fortelling: 'https://schema.org/ShortStory',
  roman: 'https://schema.org/Book',
};

/** A text from the library: poem, story, novel or lecture. `forstUtgitt` is the fixed field «Først utgitt (år)», left out when empty. */
export function tekst(
  site: URL,
  t: {
    sti: string;
    tittel: string;
    type: Teksttype;
    forfattar: string;
    lang: string;
    forstUtgitt?: number | null;
    omsettAv?: string | null;
    originalSti?: string;
  },
): JsonLdObjekt {
  return rydd({
    '@type': 'CreativeWork',
    additionalType: SCHEMATYPE[t.type],
    genre: TEKSTTYPE[t.type],
    name: t.tittel,
    url: abs(t.sti, site),
    inLanguage: t.lang,
    author: { '@type': 'Person', name: t.forfattar },
    datePublished: t.forstUtgitt ? String(t.forstUtgitt) : undefined,
    translator: t.omsettAv ? { '@type': 'Person', name: t.omsettAv } : undefined,
    translationOfWork: t.originalSti ? { '@type': 'CreativeWork', url: abs(t.originalSti, site) } : undefined,
    publisher: orgRef(site),
  });
}

/** A publication (book). `ar` is the fixed field «Utgivelsesår» for this edition. */
export function utgjeving(
  site: URL,
  u: { sti: string; tittel: string; ar?: number | null; forfattar?: string; forlag?: string | null; redaktor?: string | null },
): JsonLdObjekt {
  return rydd({
    '@type': 'Book',
    name: u.tittel,
    url: abs(u.sti, site),
    author: u.forfattar ? { '@type': 'Person', name: u.forfattar } : undefined,
    datePublished: u.ar ? String(u.ar) : undefined,
    publisher: u.forlag ? { '@type': 'Organization', name: u.forlag } : undefined,
    editor: u.redaktor ? { '@type': 'Person', name: u.redaktor } : undefined,
  });
}

/**
 * Serialises for a <script type="application/ld+json"> block. "<" is escaped so content can never
 * close the script element (e.g. a title containing "</script>").
 */
export function serialiser(data: JsonLdObjekt[]): string {
  const graf = { '@context': 'https://schema.org', '@graph': data };
  return JSON.stringify(graf).replace(/</g, '\\u003c');
}
