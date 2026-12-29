import { theme, type ThemeConfig } from "antd";

export type AppThemeMode = "light" | "dark";

const sharedTheme: ThemeConfig = {
  token: {
    borderRadius: 12,
    fontSize: 13,
    fontSizeLG: 15,
    fontSizeSM: 12,
    fontFamily: '"Manrope", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    wireframe: false,
  },
  components: {
    Card: {
      borderRadiusLG: 18,
      headerHeight: 44,
      headerHeightSM: 40,
      headerFontSize: 15,
      headerFontSizeSM: 14,
      bodyPadding: 18,
      bodyPaddingSM: 14,
      headerPadding: 16,
      headerPaddingSM: 12,
    },
    Button: {
      borderRadius: 12,
      controlHeight: 38,
      controlHeightSM: 32,
      fontWeight: 600,
    },
    Input: {
      borderRadius: 12,
      controlHeight: 38,
      controlHeightSM: 32,
    },
    InputNumber: {
      borderRadius: 12,
      controlHeight: 38,
      controlHeightSM: 32,
    },
    Select: {
      borderRadius: 12,
      controlHeight: 38,
      controlHeightSM: 32,
    },
    Tag: {
      fontSize: 12,
      lineHeight: 1.2,
    },
  },
};

export function getAntdThemeConfig(mode: AppThemeMode): ThemeConfig {
  const isDark = mode === "dark";

  return {
    ...sharedTheme,
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      ...sharedTheme.token,
      // Match the shared CSS palette while giving Ant Design literal colors for its algorithms.
      colorPrimary: isDark ? "#b8dac4" : "#46765f",
      colorInfo: isDark ? "#c6d8ee" : "#405c7b",
      colorSuccess: isDark ? "#89b49a" : "#518066",
      colorWarning: isDark ? "#d2b283" : "#a77a45",
      colorError: isDark ? "#d4919e" : "#ad6573",
      colorLink: isDark ? "#b8dac4" : "#385e49",
      colorBgBase: isDark ? "#1c2421" : "#f2f1eb",
      colorBgLayout: isDark ? "#1c2421" : "#f2f1eb",
      colorBgContainer: isDark ? "#2a352f" : "#fdfcf8",
      colorBgElevated: isDark ? "#313d36" : "#fdfcf8",
      colorFillAlter: isDark ? "#313d36" : "#edf0e9",
      colorTextBase: isDark ? "#edf2eb" : "#293a32",
      colorTextSecondary: isDark ? "#bbc9bf" : "#53645c",
      colorBorder: isDark ? "#586e60" : "#c5d2c7",
      colorBorderSecondary: isDark ? "#43554a" : "#dce4da",
    },
    components: {
      ...sharedTheme.components,
      Table: {
        borderColor: isDark ? "#43554a" : "#dce4da",
        headerBg: isDark ? "#313d36" : "#edf0e9",
        rowHoverBg: isDark ? "#33463b" : "#e4eee6",
      },
    },
  };
}
