import { ThemeConfig, theme } from 'antd';

/**
 * Centralized colour tokens & Ant Design theme configurations (same palette as asscentra-gui).
 */
export const colorTokens = {
  primary: '#4D7C0F',
  primaryHover: '#65A30D',
  primaryActive: '#3F6212',
  info: '#2563EB',
  success: '#059669',
  warning: '#D97706',
  error: '#DC2626',
  dark: {
    primary: '#A3E635',
    primaryHover: '#BEF264',
    primaryActive: '#84CC16',
    primaryText: '#1A2E05',
    bgBase: '#15171A',
    bgContainer: '#1C1F23',
    bgSidebarActive: '#1E2318',
    bgElevated: '#1C1F23',
    border: '#26292E',
    borderSecondary: '#2E3238',
    textPrimary: '#EEF0F2',
    textHeading: '#FFFFFF',
    textSecondary: '#A1A7B0',
    textMuted: '#8D939C',
    textDisabled: '#646B75',
  },
  light: {
    primary: '#4D7C0F',
    primaryHover: '#65A30D',
    primaryActive: '#3F6212',
    primaryText: '#FFFFFF',
    bgBase: '#FCFEF8',
    bgContainer: '#FFFFFF',
    bgSidebarActive: '#DDEBC5',
    bgElevated: '#FFFFFF',
    border: '#E5EDD8',
    borderSecondary: '#D4E2BF',
    textPrimary: '#1A240C',
    textHeading: '#1A240C',
    textSecondary: '#54604A',
    textMuted: '#5E6B4A',
    textDisabled: '#8A967A',
  },
  fontFamily: `var(--font-inter), "Inter", system-ui, sans-serif`,
  fontSizeBase: 13,
};

const build = (mode: 'dark' | 'light'): ThemeConfig => {
  const t = colorTokens[mode];
  return {
    algorithm: mode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: t.primary,
      colorPrimaryHover: t.primaryHover,
      colorPrimaryActive: t.primaryActive,
      colorInfo: colorTokens.info,
      colorSuccess: colorTokens.success,
      colorWarning: colorTokens.warning,
      colorError: colorTokens.error,
      colorBgBase: t.bgBase,
      colorBgContainer: t.bgContainer,
      colorBgElevated: t.bgElevated,
      colorBgLayout: t.bgBase,
      colorBorder: t.border,
      colorBorderSecondary: t.borderSecondary,
      colorText: t.textPrimary,
      colorTextHeading: t.textHeading,
      colorTextSecondary: t.textSecondary,
      colorTextDescription: t.textMuted,
      colorTextDisabled: t.textDisabled,
      fontSize: colorTokens.fontSizeBase,
      borderRadius: 8,
      fontFamily: colorTokens.fontFamily,
    },
    components: {
      Layout: { headerBg: t.bgBase, bodyBg: t.bgBase, siderBg: t.bgBase },
      Button: { primaryColor: '#ffffff', borderRadius: 8, fontWeight: 500 },
      Card: { colorBgContainer: t.bgContainer, colorBorderSecondary: t.border },
      Table: {
        colorBgContainer: t.bgContainer,
        headerBg: t.bgSidebarActive,
        colorBorderSecondary: t.border,
      },
      Tag: { borderRadiusSM: 4 },
    },
  };
};

export const darkThemeConfig: ThemeConfig = build('dark');
export const lightThemeConfig: ThemeConfig = build('light');
export default darkThemeConfig;
