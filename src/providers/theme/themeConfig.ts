import { ThemeConfig, theme } from 'antd';

/**
 * Centralized colour tokens & Ant Design theme configurations (same palette as asscentra-gui).
 */
export const colorTokens = {
  primary: '#68aafe',
  primaryHover: '#85bbfd',
  primaryActive: '#458ff6',
  info: '#0284c7',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  dark: {
    bgBase: '#191c20',
    bgContainer: '#1f2328',
    bgSidebarActive: '#152438',
    bgElevated: '#1f2328',
    border: '#2a2f36',
    borderSecondary: '#343a42',
    textPrimary: '#f8fafc',
    textHeading: '#ffffff',
    textSecondary: '#94a3b8',
    textMuted: '#64748b',
    textDisabled: '#475569',
  },
  light: {
    bgBase: '#f8fafc',
    bgContainer: '#ffffff',
    bgSidebarActive: '#f1f5f9',
    bgElevated: '#ffffff',
    border: '#e2e8f0',
    borderSecondary: '#cbd5e1',
    textPrimary: '#0f172a',
    textHeading: '#0f172a',
    textSecondary: '#64748b',
    textMuted: '#94a3b8',
    textDisabled: '#cbd5e1',
  },
  fontFamily: `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif`,
  fontSizeBase: 13,
};

const build = (mode: 'dark' | 'light'): ThemeConfig => {
  const t = colorTokens[mode];
  return {
    algorithm: mode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: colorTokens.primary,
      colorPrimaryHover: colorTokens.primaryHover,
      colorPrimaryActive: colorTokens.primaryActive,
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
