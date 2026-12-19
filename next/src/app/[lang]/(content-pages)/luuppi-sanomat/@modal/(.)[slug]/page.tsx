import PdfLightbox from '@/components/PdfLightbox';
import { getDictionary } from '@/dictionaries';
import { getStrapiUrl } from '@/libs/strapi/get-strapi-url';
import { getSanomat, getSanomatTitle } from '../../data';
import { lang as language } from 'next/root-params';

export const instant = false;

export default async function SanomatModal(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const lang = await language();
  const dictionary = await getDictionary();

  const publication = await getSanomat(slug, lang);
  if (!publication) return null;

  return (
    <PdfLightbox
      dictionary={dictionary}
      pdfUrl={getStrapiUrl(publication.pdf?.url)}
      title={getSanomatTitle(dictionary, lang, publication)}
    />
  );
}
