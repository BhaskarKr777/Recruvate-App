const isNode = typeof window === 'undefined';

const isClearAccessTokenRequested = () =>
  !isNode && new URLSearchParams(window.location.search).get('clear_access_token') === 'true';

const clearStoredAccessToken = () => {
  window.localStorage.removeItem('base44_access_token');
  window.localStorage.removeItem('token');
};

const getAppParams = () => {
  if (isClearAccessTokenRequested()) {
    clearStoredAccessToken();
  }
  const storedToken = isNode
    ? null
    : window.localStorage.getItem('base44_access_token') || window.localStorage.getItem('token');

  return {
    appId: import.meta.env.VITE_SUPABASE_URL || 'recruvate-local',
    token: storedToken,
    supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
    supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  };
};

export const appParams = {
  ...getAppParams(),
};
