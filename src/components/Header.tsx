'use client'; // if you're using Next.js app directory

import { useCallback, useEffect, useState } from 'react';
import { Dialog } from '@headlessui/react';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import Link from 'next/link';
import { useAuth } from '@/context/auth-context';
import { authServices } from '@/lib/authServices';

/**
 * Rendered by <Authenticator> when it considers the visitor signed in.
 *
 * Without children, Authenticator renders nothing in that state — which is how
 * an empty sign-in modal appeared: the Authenticator could see a valid session
 * while AuthProvider had concluded the visitor was signed out. Asking the
 * context to re-read puts the header right without a manual page refresh.
 */
function AlreadySignedIn({ onRecheck }: { onRecheck: () => void }) {
  useEffect(() => {
    onRecheck();
  }, [onRecheck]);

  return (
    <p className="text-sm text-gray-700 py-4 text-center">
      You&apos;re already signed in — updating the page&hellip;
    </p>
  );
}

export default function Header() {
  const [showLogin, setShowLogin] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isAdmin, authReady, refresh } = useAuth();
  const [authTab, setAuthTab] = useState<'signIn' | 'signUp'>('signIn');

  useEffect(() => {
    if (user) {
      setShowLogin(false); // Auto-close modal on sign-in
    }
  }, [user]);

  // Authenticator reports an authenticated visitor: sync the context and close.
  const handleAuthenticated = useCallback(() => {
    void refresh();
    setShowLogin(false);
  }, [refresh]);

  const openModal = (tab: 'signIn' | 'signUp') => {
    setMenuOpen(false);
    setAuthTab(tab);
    setShowLogin(true);
  };

  const closeMenu = () => setMenuOpen(false);

  const links = [
    { href: '/', label: 'Home' },
    { href: '/popular', label: 'Popular' },
    { href: '/about', label: 'About' },
    { href: '/safety', label: 'Safety' },
    ...(authReady && user
      ? [
          { href: '/my-patches', label: 'My Patches' },
          ...(isAdmin ? [{ href: '/admin', label: 'Admin' }] : []),
          { href: '/account', label: 'Account' },
        ]
      : []),
  ];

  // Shared by the wide-screen row and the phone menu, which differ only in layout.
  const renderNavItems = (itemClass: string) => (
    <>
      {links.map(({ href, label }) => (
        <Link key={href} href={href} onClick={closeMenu} className={itemClass}>
          {label}
        </Link>
      ))}
      {!authReady ? (
        <span
          className="inline-block h-4 w-20 rounded bg-gray-200 align-middle"
          aria-hidden="true"
        />
      ) : !user ? (
        <>
          <button onClick={() => openModal('signIn')} className={itemClass}>
            Sign in
          </button>
          <button onClick={() => openModal('signUp')} className={itemClass}>
            Create Account
          </button>
        </>
      ) : null}
    </>
  );

  return (
    <header
      className="border-b mb-4"
      onKeyDown={(e) => {
        if (e.key === 'Escape') closeMenu();
      }}
    >
      <div className="flex justify-between items-center p-4">
        <Link
          href="/"
          onClick={closeMenu}
          className="text-2xl font-bold flex items-center space-x-2"
        >
          <img
            src="/images/person-hiking-solid.svg"
            alt="Logo"
            className="h-6 w-6"
          />
          <span>Hiking Patches</span>
        </Link>

        <nav aria-label="Main" className="hidden md:block space-x-4">
          {renderNavItems('text-blue-600 hover:underline')}
        </nav>

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          className="md:hidden p-2 -mr-2 text-gray-700"
        >
          <svg
            className="h-7 w-7"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d={menuOpen ? 'M6 6l12 12M18 6L6 18' : 'M4 6h16M4 12h16M4 18h16'} />
          </svg>
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="md:hidden flex flex-col border-t px-4 py-2 text-lg"
        >
          {renderNavItems('py-3 text-left text-blue-600 hover:underline')}
        </nav>
      )}

      {/* Outside both menus, so closing the phone menu doesn't close sign-in. */}
      {authReady && !user && (
        <Dialog
          open={showLogin}
          onClose={() => setShowLogin(false)}
          className="relative z-50"
        >
          {/* Background overlay */}
          <div className="fixed inset-0 bg-black/30" aria-hidden="true" />

          {/* Centered panel */}
          <div className="fixed inset-0 flex items-center justify-center p-4">
            <Dialog.Panel className="bg-white rounded-lg p-6 w-full max-w-xl shadow-lg relative">
              <button
                onClick={() => setShowLogin(false)}
                className="absolute top-2 right-2 text-gray-500 hover:text-gray-800 text-xl"
              >
                &times;
              </button>
              <Authenticator
                initialState={authTab}
                socialProviders={[]}
                services={authServices}
              >
                {() => <AlreadySignedIn onRecheck={handleAuthenticated} />}
              </Authenticator>
            </Dialog.Panel>
          </div>
        </Dialog>
      )}
    </header>
  );
}
