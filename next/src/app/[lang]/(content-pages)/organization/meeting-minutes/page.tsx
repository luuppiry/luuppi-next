import MeetingMinutesList from './List';

export const instant = false;

interface Props {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function MeetingMinutesPage(props: Props) {
  const searchParams = await props.searchParams;

  const yearParam = Array.isArray(searchParams.year)
    ? searchParams.year[0]
    : searchParams.year;
  const parsed = yearParam ? Number.parseInt(yearParam, 10) : NaN;

  return (
    <MeetingMinutesList
      requestedYear={Number.isFinite(parsed) ? parsed : undefined}
    />
  );
}
