import { auth } from '@/auth';
import PdfLightbox from '@/components/PdfLightbox';
import { getDictionary } from '@/dictionaries';
import { getStrapiUrl } from '@/libs/strapi/get-strapi-url';
import { lang as language } from 'next/root-params';
import { connection } from 'next/server';
import { getMeetingMinute, getMeetingMinuteTitle } from '../../data';

export const instant = false;

export default async function MeetingMinuteModal(props: {
  params: Promise<{ slug: string }>;
}) {
  await connection();

  const { slug } = await props.params;
  const lang = await language();
  const dictionary = await getDictionary();
  const session = await auth();

  const user = session?.user;
  if (!user?.entraUserUuid || !user?.isLuuppiMember) return null;

  const minute = await getMeetingMinute(slug, lang);
  if (!minute) return null;

  return (
    <PdfLightbox
      dictionary={dictionary}
      pdfUrl={getStrapiUrl(minute.pdf?.url)}
      title={getMeetingMinuteTitle(
        minute.year.toString(),
        minute.shortMeetingName,
      )}
    />
  );
}
