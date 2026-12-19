'use client';
import { signIn } from '@/actions/auth';
import MobileHamburger from '@/components/MobileHamburger/MobileHamburger';
import ThemeSwitcher from '@/components/ThemeSwitcher/ThemeSwitcher';
import { Dictionary, SupportedLanguage } from '@/models/locale';
import { useSession } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { RiLoginCircleLine } from 'react-icons/ri';
import UserDropdown from '../../UserDropdown/UserDropdown';
import { isThemeSwitcherDisabled } from '@/libs/constants';

interface HeaderActionsProps {
  dictionary: Dictionary;
  lang: SupportedLanguage;
}

export default function HeaderActions({
  dictionary,
  lang,
}: HeaderActionsProps) {
  const path = usePathname();

  const { data } = useSession();
  const session = data;

  return (
    <>
      {isThemeSwitcherDisabled(path) ? null : (
        <div className="flex items-center justify-center max-lg:hidden">
          <ThemeSwitcher dictionary={dictionary.theme} />
        </div>
      )}
      {session && (
        <div className="flex items-center justify-center max-lg:hidden">
          <UserDropdown dictionary={dictionary} lang={lang} session={session} />
        </div>
      )}
      {!session && (
        <form action={signIn}>
          <button
            className={
              '[html[data-scrolled=true]_&]:text-base btn btn-ghost flex items-center rounded-lg bg-primary-600 px-4 py-2 text-lg font-bold transition-all max-xl:text-base max-lg:hidden'
            }
            type="submit"
          >
            {dictionary.general.login}
            <RiLoginCircleLine className="ml-2 inline-block" size={24} />
          </button>{' '}
        </form>
      )}
      <MobileHamburger dictionary={dictionary} lang={lang} session={session} />
    </>
  );
}
