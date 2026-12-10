import { Platform, useWindowDimensions } from 'react-native';

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isDesktop = width >= 1024;
  const isTablet = width >= 720 && width < 1024;
  const isWide = width >= 768;
  const isMobile = width < 720;

  const gridColumns = isDesktop ? 3 : isTablet ? 2 : 1;
  const maxContainerWidth = 1180;
  const horizontalPadding = isDesktop ? 32 : isTablet ? 24 : 16;

  return {
    width,
    height,
    isWeb,
    isDesktop,
    isTablet,
    isWide,
    isMobile,
    gridColumns,
    maxContainerWidth,
    horizontalPadding,
  };
}
