import { isValidISOCalendarDate } from '@/libs/constants';
import { flipSanomatLocale } from '@/libs/strapi/flip-locale';
import { getStrapiData } from '@/libs/strapi/get-strapi-data';
import { Dictionary, SupportedLanguage } from '@/models/locale';
import { APIResponseCollection, APIResponseData } from '@/types/types';
import qs from 'qs';

export type Publication = APIResponseData<'api::luuppi-sanomat.luuppi-sanomat'>;

export const getPublishedDate = (publication: Publication) =>
  publication.firstPublishedAt ||
  publication.publishedAt ||
  publication.createdAt!;

const buildQuery = (slug: string) => {
  const startOfDay = `${slug}T00:00:00.000Z`;
  const endOfDay = `${slug}T23:59:59.999Z`;

  return qs.stringify({
    populate: [
      'image',
      'pdf',
      'Seo.openGraph.openGraphImage',
      'Seo.twitter.twitterImage',
      'localizations',
      'localizations.Seo.twitter.twitterImage',
      'localizations.Seo.openGraph.openGraphImage',
    ],
    filters: { firstPublishedAt: { $gte: startOfDay, $lte: endOfDay } },
    pagination: { limit: 1 },
    sort: ['firstPublishedAt:asc'],
  });
};

/** Strips leaked interception markers like (.), (..), (...) and validates the date. */
function cleanSlug(rawSlug: string) {
  let slug = rawSlug;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    // keep raw value if it isn't valid URI encoding
  }
  slug = slug.replace(/\(\.{1,3}\)/g, '');
  return isValidISOCalendarDate(slug) ? slug : null;
}

export async function getSanomat(rawSlug: string, lang: SupportedLanguage) {
  const slug = cleanSlug(rawSlug);
  if (!slug) return null;

  // If two entries are published within same date this blows up (sorry)
  const data = await getStrapiData<
    APIResponseCollection<'api::luuppi-sanomat.luuppi-sanomat'>
  >({
    lang: 'fi',
    url: `/api/luuppi-sanomats?${buildQuery(slug)}`,
    collection: 'luuppi-sanomat',
    ignoreError: true,
    unique: true,
  });

  if (!data?.data.length) return null;
  return flipSanomatLocale(lang, data.data)[0] ?? null;
}

export function getSanomatTitle(
  dictionary: Dictionary,
  lang: SupportedLanguage,
  publication: Publication,
) {
  const date = new Date(getPublishedDate(publication))
    .toLocaleDateString(lang, { month: 'short', year: 'numeric' })
    .toLowerCase();
  return `${dictionary.general.publication} ${date}`;
}
