import { flipMeetingMinuteLocale } from '@/libs/strapi/flip-locale';
import { getStrapiData } from '@/libs/strapi/get-strapi-data';
import { SupportedLanguage } from '@/models/locale';
import { APIResponseCollection } from '@/types/types';
import qs from 'qs';

const query = qs.stringify(
  {
    populate: [
      'image',
      'pdf',
      'Seo.openGraph.openGraphImage',
      'Seo.twitter.twitterImage',
      'localizations',
      'localizations.Seo.twitter.twitterImage',
      'localizations.Seo.openGraph.openGraphImage',
    ],
    filters: { year: { $eq: '' } },
  },
  { encodeValuesOnly: true },
);

const baseUrl = `/api/meeting-minute-documents?${query}`;

function parseSlug(rawSlug: string) {
  let slug = rawSlug;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    // keep raw value if it isn't valid URI encoding
  }
  slug = slug.replace(/\(\.{1,3}\)/g, '');

  const match = slug.match(/(\d{4})-([^-]+)$/);
  if (!match) return null;
  return { year: match[1], shortMeetingName: match[2] };
}

export async function getMeetingMinute(slug: string, lang: SupportedLanguage) {
  const parsed = parseSlug(slug);
  if (!parsed) return null;

  const data = await getStrapiData<
    APIResponseCollection<'api::meeting-minute-document.meeting-minute-document'>
  >({
    lang: 'fi',
    url: `${baseUrl}${parsed.year}&filters[shortMeetingName][$eq]=${encodeURIComponent(parsed.shortMeetingName)}`,
    collection: 'meeting-minute-document',
    unique: true,
  });

  return flipMeetingMinuteLocale(lang, data.data)[0] ?? null;
}

export function getMeetingMinuteTitle(year: string, shortName: string) {
  return `${shortName}/${year}`;
}
