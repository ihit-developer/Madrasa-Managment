import { router, type Href } from 'expo-router';

export const goBackOrReplace = (fallback: Href) => {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace(fallback);
};
