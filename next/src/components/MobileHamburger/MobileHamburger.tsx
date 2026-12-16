'use client';
import { signIn, signOut } from '@/actions/auth';
import {
  isThemeSwitcherDisabled,
  NavLink,
  navLinksMobile,
} from '@/libs/constants';
import { Dictionary, SupportedLanguage } from '@/models/locale';
import { Session } from 'next-auth';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense, useCallback, useState } from 'react';
import { BiLogOutCircle } from 'react-icons/bi';
import { BsGlobe } from 'react-icons/bs';
import { FaLockOpen } from 'react-icons/fa';
import { HiMenu } from 'react-icons/hi';
import { IoMdClose } from 'react-icons/io';
import { RiLoginCircleLine } from 'react-icons/ri';
import LanguageSwitcher from '../LanguageSwitcher/LanguageSwitcher';
import ThemeSwitcher from '../ThemeSwitcher/ThemeSwitcher';

const InstallPwaButton = dynamic(() => import('./InstallPwaButton'), {
  ssr: false,
});

interface MobileNavbarProps {
  dictionary: Dictionary;
  lang: SupportedLanguage;
  session: Session | null;
}

export default function MobileHamburger({
  dictionary,
  lang,
  session,
}: MobileNavbarProps) {
  const [open, setOpen] = useState(false);
  const path = usePathname();

  const closeMenu = useCallback(() => setOpen(false), []);
  const toggleMenu = useCallback(() => setOpen((v) => !v), []);

  const displayLink = (link: NavLink): boolean => {
    const isAuthenticated = Boolean(
      link.authenticationLevel === 'authenticated' && session?.user,
    );
    const isLuuppiHato = Boolean(
      link.authenticationLevel === 'luuppi-hato' && session?.user?.isLuuppiHato,
    );
    const isUnrestricted = !link.authenticationLevel;

    // TODO: Remove this when migration period is over
    if (
      link.translation === 'migrate_account' &&
      session?.user?.isLuuppiMember
    ) {
      return false;
    }

    return isAuthenticated || isLuuppiHato || isUnrestricted;
  };

  return (
    <>
      <button
        aria-controls="mobileNavDrawer"
        aria-expanded={open}
        aria-label={
          open
            ? `${dictionary.general.close} ${dictionary.general.menu.toLowerCase()}`
            : `${dictionary.general.open} ${dictionary.general.menu.toLowerCase()}`
        }
        className="btn btn-ghost lg:hidden"
        onClick={toggleMenu}
      >
        <HiMenu size={34} />
      </button>

      <div
        aria-label={dictionary.general.menu}
        aria-modal="true"
        className="fixed inset-y-0 left-0 z-50 w-screen overflow-y-auto overflow-x-hidden bg-base-100 text-base-content will-change-transform lg:hidden"
        id="mobileNavDrawer"
        role="dialog"
        style={{
          transform: open ? 'scale(1)' : 'scale(.8)',
          opacity: open ? '1' : '0',
          pointerEvents: open ? 'auto' : 'none',
          transition:
            'transform 220ms cubic-bezier(0.4, 0, 0.2, 1), opacity .2s cubic-bezier(0.4, 0, 0.2, 1) ',
        }}
      >
        <div className="flex h-full min-h-dvh w-full gap-4 p-4">
          <ul className="menu h-max w-full flex-nowrap gap-2">
            {navLinksMobile
              .filter((link) => displayLink(link))
              .map((link, index) => (
                <li
                  key={link.translation}
                  className={`${index === navLinksMobile.length - 1 ? 'pb-6' : ''}`}
                >
                  {link.sublinks?.length ? (
                    <div className="flex items-center justify-between bg-secondary-400 font-bold text-white hover:cursor-auto hover:bg-secondary-400">
                      {
                        dictionary.navigation[
                          link.translation as keyof typeof dictionary.navigation
                        ]
                      }
                    </div>
                  ) : (
                    <Link
                      className="flex items-center justify-between font-bold"
                      href={
                        link.href?.startsWith('/')
                          ? `/${lang}${link.href as string}`
                          : link.href!
                      }
                      onClick={closeMenu}
                    >
                      <span>
                        {
                          dictionary.navigation[
                            link.translation as keyof typeof dictionary.navigation
                          ]
                        }
                      </span>
                      {link.authenticationLevel && (
                        <FaLockOpen className="text-gray-400/50" size={18} />
                      )}
                    </Link>
                  )}
                  {Boolean(link.sublinks?.length) && (
                    <ul className="my-4">
                      {link.sublinks?.map((sublink) => (
                        <li key={sublink.translation}>
                          <Link
                            className={`${
                              sublink.href === '/'
                                ? 'disabled cursor-not-allowed opacity-50'
                                : ''
                            } font-bold`} // TODO: REMOVE DISABLED LINKS
                            href={
                              sublink.href.startsWith('/')
                                ? `/${lang}${sublink.href as string}`
                                : sublink.href
                            }
                            onClick={closeMenu}
                          >
                            {
                              dictionary.navigation[
                                sublink.translation as keyof typeof dictionary.navigation
                              ]
                            }
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            <li>
              <InstallPwaButton dictionary={dictionary} />
            </li>
          </ul>

          <div className="sticky top-0 z-10 flex justify-end">
            <div className="flex h-full flex-col items-center gap-4">
              <button
                aria-label={`${dictionary.general.close} ${dictionary.general.menu.toLowerCase()}`}
                className="btn btn-circle btn-primary"
                onClick={closeMenu}
              >
                <IoMdClose size={32} />
              </button>

              <Suspense
                fallback={
                  <div className="btn btn-circle btn-ghost m-1 bg-primary-600 max-lg:bg-secondary-400">
                    <BsGlobe color="white" size={32} />
                  </div>
                }
              >
                <LanguageSwitcher />
              </Suspense>
              {isThemeSwitcherDisabled(path) ? null : (
                <ThemeSwitcher dictionary={dictionary.theme} />
              )}
              {session?.user ? (
                <button
                  aria-label={dictionary.general.logout}
                  className="btn btn-circle btn-ghost m-1 bg-error text-white"
                  type="submit"
                  onClick={async () => await signOut()}
                >
                  <BiLogOutCircle size={32} />
                </button>
              ) : (
                <button
                  aria-label={dictionary.general.login}
                  className="btn btn-circle btn-ghost m-1 bg-primary-400 text-white"
                  onClick={async () => await signIn()}
                >
                  <RiLoginCircleLine size={32} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
