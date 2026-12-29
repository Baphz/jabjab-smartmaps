import { theme, type ThemeConfig } from "antd";

export type AppThemeMode = "light" | "dark";

const sharedTheme: ThemeConfig = {
  token: {
    colorPrimary: "#245bb4",
    colorInfo: "#245bb4",
    colorSuccess: "#2fa67c",
    colorWarning: "#d9a441",
    colorError: "#d95c5c",
    borderRadius: 16,
    fontSize: 13,
    fontSizeLG: 15,
    fontSizeSM: 12,
    fontFamily: '"Manrope", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    wireframe: false,
  },
  components: {
    Card: {
      borderRadiusLG: 20,
      headerHeight: 44,
      headerHeightSM: 40,
      headerFontSize: 15,
      headerFontSizeSM: 14,
      bodyPadding: 16,
      bodyPaddingSM: 12,
      headerPadding: 16,
      headerPaddingSM: 12,
    },
    Button: {
      borderRadius: 12,
      controlHeight: 36,
      controlHeightSM: 30,
      fontWeight: 600,
    },
    Input: {
      borderRadius: 12,
      controlHeight: 36,
      controlHeightSM: 30,
    },
    InputNumber: {
      borderRadius: 12,
      controlHeight: 36,
      controlHeightSM: 30,
    },
    Select: {
      borderRadius: 12,
      controlHeight: 36,
      controlHeightSM: 30,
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
      colorPrimary: isDark ? "#a9ccff" : "#245bb4",
      colorInfo: isDark ? "#a9ccff" : "#245bb4",
      colorBgBase: isDark ? "#101927" : "#f2f5fa",
      colorBgLayout: isDark ? "#101927" : "#f2f5fa",
      colorBgContainer: isDark ? "#172438" : "#ffffff",
      colorFillAlter: isDark ? "#203048" : "#edf2f8",
      colorTextBase: isDark ? "#edf4ff" : "#16263c",
      colorBorderSecondary: isDark ? "#33455f" : "#dce5f0",
    },
    components: {
      ...sharedTheme.components,
      Table: {
        borderColor: isDark ? "#33455f" : "#dce5f0",
        headerBg: isDark ? "#203048" : "#f2f5fa",
      },
    },
  };
}
