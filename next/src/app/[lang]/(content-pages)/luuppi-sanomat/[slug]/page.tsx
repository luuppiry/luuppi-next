import LuuppiSanomatList from '../List';
import PdfLightbox from '@/components/PdfLightbox';
import { getDictionary } from '@/dictionaries';
import { toCalendarDate } from '@/libs/constants';
import { formatMetadata } from '@/libs/strapi/format-metadata';
import { getStrapiData } from '@/libs/strapi/get-strapi-data';
import { getStrapiUrl } from '@/libs/strapi/get-strapi-url';
import { getSanomat, getSanomatTitle } from '../data';
import { APIResponseCollection } from '@/types/types';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { lang as language } from 'next/root-params';

interface LuuppiSanomatProps {
  params: Promise<{ slug: string }>;
}

export const instant = false;

export default async function LuuppiSanomatPublication(
  props: LuuppiSanomatProps,
) {
  const { slug } = await props.params;
  const lang = await language();
  const dictionary = await getDictionary();

  const publication = await getSanomat(slug, lang);
  if (!publication) notFound();

  return (
    <>
      <LuuppiSanomatList />
      <PdfLightbox
        closeHref={`/${lang}/luuppi-sanomat`}
        dictionary={dictionary}
        pdfUrl={getStrapiUrl(publication.pdf?.url)}
        title={getSanomatTitle(dictionary, lang, publication)}
      />
    </>
  );
}

export async function generateMetadata(
  props: LuuppiSanomatProps,
): Promise<Metadata> {
  const { slug } = await props.params;
  const lang = await language();
  const publication = await getSanomat(slug, lang);

  // Invalid slug, or no version of the content exists in the requested language
  if (!publication?.Seo?.id) return {};

  return formatMetadata(
    { data: publication },
    `/${lang}/luuppi-sanomat/${slug}`,
  );
}

export async function generateStaticParams() {
  const pageData = await getStrapiData<
    APIResponseCollection<'api::luuppi-sanomat.luuppi-sanomat'>
  >({
    lang: 'fi',
    url: '/api/luuppi-sanomats?pagination[pageSize]=500',
    collection: 'luuppi-sanomat',
  });

  return pageData.data.map((sanomat) => ({
    slug: toCalendarDate(sanomat.firstPublishedAt || sanomat.publishedAt!),
  }));
}
