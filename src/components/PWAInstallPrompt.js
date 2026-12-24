import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaTimes, FaDownload } from 'react-icons/fa';

const PWAInstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Check if device is iOS
    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    setIsIOS(isIOSDevice);

    // Check if app is already installed
    const isInStandaloneMode = () =>
      (window.matchMedia('(display-mode: standalone)').matches) ||
      (window.navigator.standalone) ||
      document.referrer.includes('android-app://');

    if (isInStandaloneMode()) {
      return; // Don't show install prompt if already installed
    }

    // Check if user has dismissed the prompt in this session
    if (sessionStorage.getItem('installPromptDismissed')) {
      return;
    }

    let showTimer;

    // iOS has no beforeinstallprompt event, so show manual instructions instead
    if (isIOSDevice) {
      showTimer = setTimeout(() => setShowInstallPrompt(true), 5000);
      return () => clearTimeout(showTimer);
    }

    // Only offer the install card once the browser confirms the app can be
    // installed; otherwise the Install button would have nothing to trigger.
    const handleBeforeInstallPrompt = (e) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later
      setDeferredPrompt(e);
      clearTimeout(showTimer);
      showTimer = setTimeout(() => setShowInstallPrompt(true), 3000);
    };

    const handleAppInstalled = () => {
      setShowInstallPrompt(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      clearTimeout(showTimer);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      return;
    }

    // Show the install prompt
    deferredPrompt.prompt();

    // Wait for the user to respond, then don't ask again this session
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    handleClose();
  };

  const handleClose = () => {
    setShowInstallPrompt(false);
    // Don't show again for this session
    sessionStorage.setItem('installPromptDismissed', 'true');
  };

  // Don't show if user has already dismissed it this session
  if (sessionStorage.getItem('installPromptDismissed')) {
    return null;
  }

  return (
    <AnimatePresence>
      {showInstallPrompt && (deferredPrompt || isIOS) && (
        // Deliberately no full-screen backdrop: shoppers must be able to keep
        // using the page (e.g. Add to Cart) while this card is showing.
        <motion.div
          className="fixed bottom-24 md:bottom-4 left-4 right-4 md:left-auto md:w-96 z-40 bg-white rounded-2xl p-4 border border-secondary-200 shadow-2xl"
          role="complementary"
          aria-label="Install Gatangu App"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
        >
          <div className="flex justify-between items-start mb-4">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center mr-3">
                <img
                  src="/images/logo.jpg"
                  alt="Gatangu Logo"
                  className="w-8 h-8 rounded-lg object-cover"
                />
              </div>
              <div>
                <h3 className="font-bold text-lg text-gray-800">Install Gatangu App</h3>
                <p className="text-sm text-gray-500">Get the best shopping experience</p>
              </div>
            </div>
            <button
              onClick={handleClose}
              aria-label="Close"
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <FaTimes className="text-lg" />
            </button>
          </div>

          {isIOS ? (
            <div className="text-center">
              <p className="text-sm text-gray-600 mb-4">
                To install this app on your iPhone/iPad:
              </p>
              <div className="bg-blue-50 p-3 rounded-lg text-left text-sm text-gray-700 mb-4">
                <p className="mb-1">1. Tap the Share button <span className="font-mono">⎄</span></p>
                <p className="mb-1">2. Scroll down and tap "Add to Home Screen"</p>
                <p>3. Tap "Add" to confirm</p>
              </div>
              <button
                onClick={handleClose}
                className="w-full bg-gray-500 hover:bg-gray-600 text-white py-3 rounded-xl font-semibold transition-colors"
              >
                Got it!
              </button>
            </div>
          ) : (
            <div className="flex space-x-3">
              <button
                onClick={handleClose}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-3 rounded-xl font-semibold transition-colors"
              >
                Maybe Later
              </button>
              <button
                onClick={handleInstallClick}
                className="flex-1 bg-primary-500 hover:bg-primary-600 text-white py-3 rounded-xl font-semibold transition-colors flex items-center justify-center space-x-2"
              >
                <FaDownload className="text-sm" />
                <span>Install</span>
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PWAInstallPrompt;