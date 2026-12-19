import MeetingMinutesList from '@/app/[lang]/(content-pages)/organization/meeting-minutes/List';
import { auth } from '@/auth';
import PdfLightbox from '@/components/PdfLightbox';
import { getDictionary } from '@/dictionaries';
import { formatMetadata } from '@/libs/strapi/format-metadata';
import { getStrapiData } from '@/libs/strapi/get-strapi-data';
import { getStrapiUrl } from '@/libs/strapi/get-strapi-url';
import { APIResponseCollection } from '@/types/types';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { lang as language } from 'next/root-params';
import { connection } from 'next/server';
import { getMeetingMinute, getMeetingMinuteTitle } from '../data';

interface Props {
  params: Promise<{ slug: string }>;
}

export const instant = false;

export default async function MeetingMinutePage(props: Props) {
  await connection();

  const { slug } = await props.params;
  const lang = await language();
  const dictionary = await getDictionary();
  const session = await auth();

  const minute = await getMeetingMinute(slug, lang);
  if (!minute) notFound();

  const title = getMeetingMinuteTitle(
    minute.year.toString(),
    minute.shortMeetingName,
  );

  const user = session?.user;
  const isMember = Boolean(user?.entraUserUuid && user?.isLuuppiMember);

  if (!isMember) {
    return (
      <div className="relative flex flex-col gap-12">
        <h1>{title}</h1>
        <p>{dictionary.pages_meeting_minutes_year.unauthorized}</p>
      </div>
    );
  }

  return (
    <>
      <MeetingMinutesList requestedYear={minute.year} />
      {isMember && (
        <PdfLightbox
          closeHref={`/${lang}/organization/meeting-minutes?year=${minute.year}`}
          dictionary={dictionary}
          pdfUrl={getStrapiUrl(minute.pdf?.url)}
          title={getMeetingMinuteTitle(
            minute.year.toString(),
            minute.shortMeetingName,
          )}
        />
      )}
    </>
  );
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params;
  const lang = await language();
  const minute = await getMeetingMinute(slug, lang);

  // No version of the content exists in the requested language
  if (!minute?.Seo?.id) return {};

  return formatMetadata(
    { data: minute },
    `/${lang}/organization/meeting-minutes/${slug}`,
  );
}

export async function generateStaticParams() {
  const pageData = await getStrapiData<
    APIResponseCollection<'api::meeting-minute-document.meeting-minute-document'>
  >({
    lang: 'fi',
    url: '/api/meeting-minute-documents?pagination[pageSize]=100',
    collection: 'meeting-minute-document',
  });

  return pageData.data.map((doc) => ({
    slug: `${doc.year}-${doc.shortMeetingName}`,
  }));
}
