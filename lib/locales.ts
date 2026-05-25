export const getCurrentLanguage = () => {
  // Currently only supporting English
  return 'en';
};

export const getCurrentLocale = () => {
  // Currently only supporting en-US
  return { code: 'en-US', name: 'English (United States)' };
};
